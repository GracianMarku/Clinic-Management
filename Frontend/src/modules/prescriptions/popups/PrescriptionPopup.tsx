import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { prescriptionErrorKey } from "../sdk/prescriptionsApi";

interface Props {
  title: string;
  description: string;
  onClose: () => void;
  onSuccess?: () => void;
  submit?: (fields: FormData) => Promise<void>;
  validate?: (fields: FormData) => string | undefined;
  deleting?: boolean;
  submitLabel?: string;
  disabled?: boolean;
  children?: ReactNode;
}

export default function PrescriptionPopup({ title, description, onClose, onSuccess, submit, validate, submitLabel, deleting, disabled, children }: Props) {
  const { t } = useTranslation("prescriptions");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const pending = useRef(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submit || disabled || pending.current) return;
    const form = event.currentTarget;
    const invalid = form.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input:invalid, select:invalid, textarea:invalid");
    if (invalid) {
      setError(invalid.validity.rangeOverflow ? "errors.future" : invalid.validity.valueMissing || invalid.validity.patternMismatch ? "errors.required" : "errors.validation");
      invalid.focus();
      return;
    }
    const fields = new FormData(form);
    const validationError = validate?.(fields);
    if (validationError) {
      setError(validationError);
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await submit(fields);
      if (form.isConnected) { onClose(); onSuccess?.(); }
    } catch (failure) {
      if (form.isConnected) setError(prescriptionErrorKey(failure));
    } finally {
      pending.current = false;
      if (form.isConnected) setBusy(false);
    }
  }

  return <Dialog.Root open onOpenChange={(open) => { if (!open && !pending.current) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-40 bg-slate-950/35" />
      <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 outline-none sm:p-6">
        <Dialog.Title className="pr-10 text-lg font-semibold tracking-tight">{title}</Dialog.Title>
        <Dialog.Description className="mt-2 mb-5 text-sm leading-6 text-slate-500">{description}</Dialog.Description>
        <Dialog.Close render={<Button variant="ghost" size="icon-lg" disabled={busy} />} className="absolute top-4 right-4" aria-label={t("actions.close")}><X aria-hidden="true" /></Dialog.Close>
        <form noValidate className="space-y-4" aria-busy={busy} onSubmit={(event) => void handleSubmit(event)}>
          {children && <fieldset disabled={busy} className="space-y-4">{children}</fieldset>}
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(error)}</p>}
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
            {submit && <Button type="submit" variant={deleting ? "destructive" : "default"} disabled={busy || disabled}>{!busy && submitLabel ? submitLabel : t(deleting ? (busy ? "actions.deleting" : "actions.delete") : (busy ? "actions.saving" : "actions.save"))}</Button>}
          </div>
        </form>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
