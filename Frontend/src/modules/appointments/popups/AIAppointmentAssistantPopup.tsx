import { LoaderCircle, Sparkles } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import AIAppointmentResults from "../components/AIAppointmentResults";
import AppointmentVoiceControls from "../components/AppointmentVoiceControls";
import { useAIAppointmentCommand } from "../hooks/useAIAppointmentCommand";
import { useAppointments } from "../hooks/useAppointments";
import { useAudioRecorder } from "../hooks/useAudioRecorder";
import { appointmentAssistantErrorKey } from "../sdk/aiAppointmentApi";
import type { AppointmentSlotPrefill } from "../types";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

const messageLimit = 500;
const examples = ["tomorrow", "afternoon", "booking"] as const;

interface Props {
  onClose: () => void;
  onSelectSlot: (slot: AppointmentSlotPrefill) => void;
  onOpenManual: () => void;
}

export default function AIAppointmentAssistantPopup({ onClose, onSelectSlot, onOpenManual }: Props) {
  const { t } = useTranslation("appointments");
  const inputId = useId();
  const { createAppointment } = useAppointments();
  const command = useAIAppointmentCommand();
  const voice = useAudioRecorder();
  const [message, setMessage] = useState("");
  const [pendingTranscript, setPendingTranscript] = useState<string | null>(null);
  const [reviewTranscript, setReviewTranscript] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const confirmation = useRef(false);
  const voiceBlocksCommand = voice.busy || pendingTranscript !== null;
  const commandTooLong = message.length > messageLimit;

  function changeMessage(value: string) {
    command.reset();
    setBookingError(null);
    setReviewTranscript(false);
    setMessage(value);
  }

  function applyTranscript(value: string) {
    changeMessage(value);
    setPendingTranscript(null);
    setReviewTranscript(true);
  }

  function receiveTranscript(text: string) {
    if (message.trim()) setPendingTranscript(text);
    else applyTranscript(text);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (confirmation.current || voiceBlocksCommand || command.isPending || !message.trim() || commandTooLong) return;
    setBookingError(null);
    setReviewTranscript(false);
    void command.submit(message.trim());
  }

  async function confirm() {
    const result = command.result;
    if (confirmation.current || voiceBlocksCommand || result?.status !== "BookingPreview" || !result.bookingPreview) return;

    confirmation.current = true;
    setConfirming(true);
    setBookingError(null);
    try {
      await createAppointment(result.bookingPreview.createRequest);
    } catch (error: unknown) {
      const key = appointmentAssistantErrorKey(error, true);
      if (key === "assistant.errors.slotTaken") command.reset();
      setBookingError(key);
      confirmation.current = false;
      setConfirming(false);
      return;
    }
    onClose();
  }

  const errorKey = bookingError ?? (command.error ? appointmentAssistantErrorKey(command.error) : null);

  return <AppointmentPopupFrame open onClose={() => { voice.cancel(); onClose(); }} busy={confirming}
    title={t("assistant.title")} description={t("assistant.description")}>
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-3" aria-busy={command.isPending || confirming}>
        <div>
          <label htmlFor={inputId} className="text-sm font-medium text-slate-800">{t("assistant.command")}</label>
          <textarea id={inputId} rows={3} required maxLength={messageLimit} disabled={confirming || voiceBlocksCommand} value={message}
            onChange={(event) => changeMessage(event.target.value)}
            placeholder={t("assistant.placeholder")}
            className="mt-2 w-full resize-y rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-60" />
        </div>
        <AppointmentVoiceControls voice={voice} disabled={confirming || command.isPending || pendingTranscript !== null}
          onStart={(language) => void voice.start(language, receiveTranscript)} />
        {reviewTranscript && <p role="status" className="text-sm font-medium text-teal-800">{t("assistant.voice.review")}</p>}
        {commandTooLong && <p role="alert" className="text-sm text-destructive">{t("assistant.voice.commandTooLong", { limit: messageLimit })}</p>}
        <div className="flex justify-end">
          <Button type="submit" disabled={command.isPending || confirming || voiceBlocksCommand || commandTooLong || !message.trim()}>
            {command.isPending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Sparkles aria-hidden="true" />}
            {t(command.isPending ? "assistant.loading" : "assistant.submit")}
          </Button>
        </div>
      </form>
      {pendingTranscript !== null && <section className="space-y-3 rounded-xl border border-teal-200 bg-teal-50/50 p-4">
        <h3 className="text-sm font-medium text-slate-800">{t("assistant.voice.review")}</h3>
        <p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words text-sm text-slate-700">{pendingTranscript}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => applyTranscript(pendingTranscript)}>{t("assistant.voice.replace")}</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyTranscript(`${message}\n${pendingTranscript}`)}>{t("assistant.voice.append")}</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setPendingTranscript(null)}>{t("assistant.voice.discard")}</Button>
        </div>
      </section>}
      {!command.result && !voiceBlocksCommand && <section className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <h3 className="text-sm font-medium text-slate-800">{t("assistant.examples.label")}</h3>
        <ul className="space-y-1">
          {examples.map((example) => <li key={example}>
            <button type="button" disabled={confirming} onClick={() => changeMessage(t(`assistant.examples.${example}`))}
              className="w-full rounded-md px-2 py-1.5 text-left text-sm leading-5 text-slate-700 hover:bg-white hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60">
              {t(`assistant.examples.${example}`)}
            </button>
          </li>)}
        </ul>
      </section>}
      <div aria-live="polite" className="empty:hidden">
        {errorKey && <p role="alert" className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-destructive last:mb-0">{t(errorKey)}</p>}
        {command.result && !voiceBlocksCommand && <AIAppointmentResults result={command.result} confirming={confirming} onConfirm={() => void confirm()}
          onCancelPreview={() => { command.reset(); setBookingError(null); }} onSelectSlot={onSelectSlot} onOpenManual={onOpenManual} />}
      </div>
    </div>
  </AppointmentPopupFrame>;
}
