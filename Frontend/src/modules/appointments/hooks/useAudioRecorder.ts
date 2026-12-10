import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { appointmentTranscriptionErrorKey, transcribeAppointmentAudio } from "../sdk/aiAppointmentApi";
import type { AppointmentTranscriptionLanguage } from "../sdk/aiAppointmentTypes";

const recordingFormats = [
  "audio/webm;codecs=opus", "audio/webm",
  "audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/m4a",
  "audio/ogg;codecs=opus", "audio/ogg", "audio/wav",
];
const extensions: Partial<Record<string, string>> = {
  "audio/webm": "webm",
  "video/webm": "webm",
  "audio/mp4": "mp4",
  "video/mp4": "mp4",
  "audio/m4a": "m4a",
  "audio/x-m4a": "m4a",
  "audio/ogg": "ogg",
  "application/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
};

function positiveLimit(value: string | undefined, fallback: number, maximum: number) {
  const limit = Number(value);
  return Number.isSafeInteger(limit) && limit > 0 && limit <= maximum ? limit : fallback;
}

export const maxRecordingSeconds = positiveLimit(import.meta.env.VITE_APPOINTMENT_VOICE_MAX_SECONDS, 60, 2_147_483);
const maxAudioBytes = positiveLimit(import.meta.env.VITE_APPOINTMENT_VOICE_MAX_UPLOAD_BYTES, 5 * 1024 * 1024, 25_000_000);

type VoiceState =
  | { status: "idle" | "requesting" | "stopping" | "transcribing" }
  | { status: "recording"; elapsedSeconds: number }
  | { status: "error"; errorKey: string };

interface RecordingSession {
  recorder?: MediaRecorder;
  stream?: MediaStream;
  request?: AbortController;
  elapsedTimer?: number;
  stopTimer?: number;
  stopping?: boolean;
  chunks: Blob[];
  bytes: number;
}

function clearTimers(session: RecordingSession) {
  window.clearInterval(session.elapsedTimer);
  window.clearTimeout(session.stopTimer);
  session.elapsedTimer = undefined;
  session.stopTimer = undefined;
}

function startTimers(session: RecordingSession, onTick: (seconds: number) => void, onLimit: () => void) {
  const startedAt = performance.now();
  session.elapsedTimer = window.setInterval(() => {
    const elapsedSeconds = Math.floor((performance.now() - startedAt) / 1000);
    onTick(Math.min(maxRecordingSeconds, elapsedSeconds));
  }, 250);
  session.stopTimer = window.setTimeout(onLimit, maxRecordingSeconds * 1000);
}

function releaseRecorder(session: RecordingSession) {
  const recorder = session.recorder;
  session.recorder = undefined;
  if (!recorder) return;

  recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
  try {
    if (recorder.state !== "inactive") recorder.stop();
  } catch {
    // The stream still needs to be released if the recorder has already shut down.
  }
}

function dispose(session: RecordingSession) {
  clearTimers(session);
  releaseRecorder(session);
  session.stream?.getTracks().forEach((track) => track.stop());
  session.stream = undefined;
  session.request?.abort();
  session.request = undefined;
  session.chunks = [];
}

export function useAudioRecorder() {
  const active = useRef<RecordingSession | null>(null);
  const [state, setState] = useState<VoiceState>({ status: "idle" });

  useEffect(() => () => {
    const session = active.current;
    active.current = null;
    if (session) dispose(session);
  }, []);

  function finishSession(session: RecordingSession, next: VoiceState) {
    if (active.current !== session) return false;
    active.current = null;
    dispose(session);
    setState(next);
    return true;
  }

  function fail(session: RecordingSession, errorKey: string) {
    finishSession(session, { status: "error", errorKey });
  }

  function stopSession(session: RecordingSession) {
    if (active.current !== session || session.stopping || session.recorder?.state !== "recording") return;
    session.stopping = true;
    clearTimers(session);
    setState({ status: "stopping" });
    try {
      session.recorder.stop();
    } catch {
      fail(session, "assistant.voice.recordingFailed");
    }
  }

  async function start(language: AppointmentTranscriptionLanguage | undefined, onTranscript: (text: string) => void) {
    if (active.current) return;
    if (!window.isSecureContext) {
      setState({ status: "error", errorKey: "assistant.voice.insecure" });
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined" ||
      typeof MediaRecorder.isTypeSupported !== "function") {
      setState({ status: "error", errorKey: "assistant.voice.unsupported" });
      return;
    }
    const supportedFormats = recordingFormats.filter((format) => MediaRecorder.isTypeSupported(format));
    if (!supportedFormats.length) {
      setState({ status: "error", errorKey: "assistant.voice.unsupportedFormat" });
      return;
    }

    const session: RecordingSession = { chunks: [], bytes: 0 };
    active.current = session;
    setState({ status: "requesting" });

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      const denied = error instanceof DOMException && (error.name === "NotAllowedError" || error.name === "SecurityError");
      fail(session, denied ? "assistant.voice.permissionDenied" : "assistant.voice.microphoneUnavailable");
      return;
    }
    if (active.current !== session) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    session.stream = stream;

    for (const mimeType of supportedFormats) {
      try {
        const recorder = new MediaRecorder(stream, { mimeType });
        session.recorder = recorder;
        recorder.ondataavailable = ({ data }) => {
          if (active.current !== session || !data.size) return;
          session.bytes += data.size;
          if (session.bytes > maxAudioBytes) {
            fail(session, "assistant.voice.tooLarge");
            return;
          }
          session.chunks.push(data);
        };
        recorder.onerror = () => fail(session, "assistant.voice.recordingFailed");
        recorder.onstop = () => void transcribe(session, recorder.mimeType || mimeType, language, onTranscript);
        recorder.start(1000);
        setState({ status: "recording", elapsedSeconds: 0 });
        startTimers(session, (elapsedSeconds) => {
          if (active.current !== session || session.stopping) return;
          setState({ status: "recording", elapsedSeconds });
        }, () => stopSession(session));
        return;
      } catch {
        // Some browsers advertise a format that they cannot start with this input.
        releaseRecorder(session);
      }
    }
    fail(session, "assistant.voice.unsupportedFormat");
  }

  async function transcribe(session: RecordingSession, recorderType: string,
    language: AppointmentTranscriptionLanguage | undefined, onTranscript: (text: string) => void) {
    if (active.current !== session || session.request) return;
    if (!session.stopping) {
      fail(session, "assistant.voice.recordingFailed");
      return;
    }

    const chunks = session.chunks;
    dispose(session);
    const contentType = chunks.find((chunk) => chunk.type && chunk.type !== "application/octet-stream")?.type || recorderType;
    const extension = extensions[contentType.split(";")[0].trim().toLowerCase()];
    const audio = new Blob(chunks, { type: contentType });
    if (!audio.size || audio.size > maxAudioBytes || !extension) {
      fail(session, !audio.size ? "assistant.voice.emptyRecording"
        : audio.size > maxAudioBytes ? "assistant.voice.tooLarge" : "assistant.voice.unsupportedFormat");
      return;
    }

    const request = new AbortController();
    session.request = request;
    setState({ status: "transcribing" });
    try {
      const response = await transcribeAppointmentAudio(audio, `recording.${extension}`, language, request.signal);
      if (active.current !== session) return;
      session.request = undefined;
      const text = typeof response.text === "string" ? response.text.trim() : "";
      if (!text) {
        fail(session, "assistant.voice.emptyTranscription");
        return;
      }
      if (finishSession(session, { status: "idle" })) onTranscript(text);
    } catch (error) {
      if (axios.isCancel(error)) finishSession(session, { status: "idle" });
      else fail(session, appointmentTranscriptionErrorKey(error));
    }
  }

  return {
    state,
    busy: state.status !== "idle" && state.status !== "error",
    start,
    stop: () => { if (active.current) stopSession(active.current); },
    cancel: () => { if (active.current) finishSession(active.current, { status: "idle" }); },
  };
}
