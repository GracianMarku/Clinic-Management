import axios from "axios";
import apiClient from "@/lib/apiClient";
import { appointmentErrorKey } from "./appointmentsApi";
import type {
  AIAppointmentCommandRequestDto, AIAppointmentCommandResponseDto,
  AppointmentTranscriptionLanguage, AppointmentTranscriptionResponseDto,
} from "./aiAppointmentTypes";

export async function runAppointmentCommand(
  dto: AIAppointmentCommandRequestDto, signal: AbortSignal,
): Promise<AIAppointmentCommandResponseDto> {
  return (await apiClient.post<AIAppointmentCommandResponseDto>("/api/ai/appointments/command", dto, { signal })).data;
}

export function appointmentAssistantErrorKey(error: unknown, confirming = false): string {
  if (axios.isAxiosError(error)) {
    switch (error.response?.status) {
      case 400: return confirming ? "errors.validation" : "assistant.errors.validation";
      case 409: return confirming ? "assistant.errors.slotTaken" : "errors.conflict";
      case 503: return appointmentProviderErrorKey(error.response.data?.code);
    }
  }
  const key = appointmentErrorKey(error);
  return key === "errors.request" ? "assistant.errors.request" : key;
}

export async function transcribeAppointmentAudio(
  audio: Blob, fileName: string, language: AppointmentTranscriptionLanguage | undefined, signal: AbortSignal,
): Promise<AppointmentTranscriptionResponseDto> {
  const form = new FormData();
  form.append("audio", audio, fileName);
  if (language) form.append("language", language);

  return (await apiClient.post<AppointmentTranscriptionResponseDto>("/api/ai/appointments/transcribe", form, {
    signal,
    // Clear the shared JSON default so the browser can set the multipart boundary.
    headers: { "Content-Type": undefined },
    timeout: 60_000,
  })).data;
}

export function appointmentTranscriptionErrorKey(error: unknown): string {
  if (!axios.isAxiosError(error)) return "assistant.voice.transcriptionFailed";
  switch (error.response?.status) {
    case 400: return "assistant.voice.invalidAudio";
    case 415: return "assistant.voice.unsupportedAudio";
    case 401: return "errors.unauthorized";
    case 403: return "errors.forbidden";
    case 413: return "assistant.voice.tooLarge";
    case 422: return "assistant.voice.emptyTranscription";
    case 503: return appointmentProviderErrorKey(error.response.data?.code);
    default: return error.response ? "assistant.voice.transcriptionFailed" : "errors.network";
  }
}

function appointmentProviderErrorKey(code: unknown): string {
  switch (code) {
    case "languageHint": return "assistant.voice.languageHint";
    case "providerRateLimit": return "assistant.errors.providerRateLimit";
    case "modelConfiguration":
    case "providerAuthentication":
    case "providerRequest": return "assistant.errors.providerConfiguration";
    case "invalidIntentResponse": return "assistant.errors.invalidIntentResponse";
    case "invalidProviderResponse": return "assistant.voice.transcriptionFailed";
    default: return "assistant.errors.provider";
  }
}
