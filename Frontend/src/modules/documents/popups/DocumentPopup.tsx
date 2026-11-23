import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { documentErrorKey } from "../sdk/documentsApi";

export default function DocumentPopup({ title, description, disabled, deleting, onClose, onSuccess, submit, children }: {
  title: string; description: string; disabled?: boolean; deleting?: boolean;
  onClose: () => void; onSuccess?: () => void;
  submit: (fields: FormData) => Promise<void>; children?: ReactNode;
}) {
  const { t } = useTranslation("documents");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const pending = useRef(false);

  async function save(form: HTMLFormElement) {
    if (pending.current || disabled) return;
    const invalid = form.querySelector<HTMLElement>(":invalid:not(fieldset)");
    if (invalid) {
      setError("errors.required");
      invalid.focus();
      return;
    }
    pending.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await submit(new FormData(form));
      if (form.isConnected) { onClose(); onSuccess?.(); }
    } catch (failure) {
      if (form.isConnected) setError(documentErrorKey(failure));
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
        <Dialog.Description className="mt-2 mb-5 text-sm text-slate-500">{description}</Dialog.Description>
        <Dialog.Close render={<Button variant="ghost" size="icon-lg" disabled={busy} />} className="absolute top-4 right-4" aria-label={t("actions.close")}><X aria-hidden="true" /></Dialog.Close>
        <form noValidate className="space-y-4" aria-busy={busy} onSubmit={(event) => { event.preventDefault(); void save(event.currentTarget); }}>
          {children && <fieldset disabled={busy} className="space-y-4">{children}</fieldset>}
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(error)}</p>}
          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
            <Button type="submit" variant={deleting ? "destructive" : "default"} disabled={busy || disabled}>{t(deleting ? (busy ? "actions.deleting" : "actions.delete") : (busy ? "actions.saving" : "actions.save"))}</Button>
          </div>
        </form>
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
