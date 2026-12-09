import { LoaderCircle, Mic, Square } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { maxRecordingSeconds, type useAudioRecorder } from "../hooks/useAudioRecorder";
import type { AppointmentTranscriptionLanguage } from "../sdk/aiAppointmentTypes";

interface Props {
  voice: ReturnType<typeof useAudioRecorder>;
  onStart: (language?: AppointmentTranscriptionLanguage) => void;
  disabled: boolean;
}

function formatElapsed(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

export default function AppointmentVoiceControls({ voice, onStart, disabled }: Props) {
  const { t, i18n } = useTranslation("appointments");
  const [automatic, setAutomatic] = useState(false);
  const language = i18n.resolvedLanguage === "sq" ? "sq" : "en";
  const { state } = voice;

  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      {voice.busy ? <>
        {state.status === "recording" ? <>
          <span role="status" className="inline-flex items-center gap-2 text-sm font-medium text-red-700">
            <span aria-hidden="true" className="size-2 rounded-full bg-red-600 motion-safe:animate-pulse" />
            {t("assistant.voice.recording")}
          </span>
          <span role="timer" aria-live="off" className="text-sm tabular-nums text-slate-600">
            {formatElapsed(state.elapsedSeconds)} / {formatElapsed(maxRecordingSeconds)}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={voice.stop}>
            <Square aria-hidden="true" />{t("assistant.voice.stop")}
          </Button>
        </> : <span role="status" className="inline-flex items-center gap-2 text-sm text-slate-600">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          {t(`assistant.voice.${state.status}`)}
        </span>}
        <Button type="button" size="sm" variant="ghost" onClick={voice.cancel}>
          {t(state.status === "transcribing" ? "assistant.voice.cancelTranscription" : "assistant.voice.cancel")}
        </Button>
      </> : <>
        <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => onStart(automatic ? undefined : language)}>
          <Mic aria-hidden="true" />{t("assistant.voice.start")}
        </Button>
        <select aria-label={t("assistant.voice.language")} disabled={disabled}
          value={automatic ? "auto" : "app"} onChange={(event) => setAutomatic(event.target.value === "auto")}
          className="max-w-full rounded-md border border-input bg-white px-2 py-1.5 text-xs text-slate-700 disabled:opacity-60">
          <option value="app">{t(`assistant.voice.language_${language}`)}</option>
          <option value="auto">{t("assistant.voice.automatic")}</option>
        </select>
      </>}
    </div>
    <p className="text-xs text-slate-500">{t("assistant.voice.privacy")}</p>
    {state.status === "error" && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-destructive">{t(state.errorKey)}</p>}
  </div>;
}
