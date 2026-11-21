import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useVisits } from "../hooks/useVisits";
import { visitErrorKey } from "../sdk/visitsApi";
import VisitPopupFrame from "./VisitPopupFrame";

export default function DeleteVisitPopup({ id, onClose, onDeleted }: { id: number; onClose: () => void; onDeleted?: () => void }) {
  const { t } = useTranslation("visits");
  const { deleteVisit } = useVisits();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const submitting = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    submitting.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await deleteVisit(id);
      if (!form.isConnected) return;
      onClose();
      onDeleted?.();
    } catch (failure) {
      if (form.isConnected) setError(visitErrorKey(failure));
    } finally {
      submitting.current = false;
      if (form.isConnected) setBusy(false);
    }
  }

  return <VisitPopupFrame title={t("actions.delete")} description={t("delete.description", { id })} busy={busy} onClose={onClose}>
    <form onSubmit={(event) => void submit(event)} aria-busy={busy} className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(error)}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
        <Button type="submit" variant="destructive" disabled={busy}>{t(busy ? "actions.deleting" : "actions.delete")}</Button>
      </div>
    </form>
  </VisitPopupFrame>;
}
