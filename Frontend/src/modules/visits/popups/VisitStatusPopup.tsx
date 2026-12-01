import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useVisits } from "../hooks/useVisits";
import { visitErrorKey } from "../sdk/visitsApi";
import type { Visit } from "../sdk/visitsTypes";
import VisitPopupFrame from "./VisitPopupFrame";

export default function VisitStatusPopup({ visit, onClose, onSaved }: {
  visit: Visit; onClose: () => void; onSaved: () => void;
}) {
  const { t } = useTranslation("visits");
  const { updateVisit } = useVisits();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const submitting = useRef(false);
  const reopening = visit.status === "Completed";
  const label = t(reopening ? "actions.reopen" : "actions.complete");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const { visitId, ...dto } = visit;
      await updateVisit(visitId, { ...dto, status: reopening ? "Draft" : "Completed" });
      onSaved();
      onClose();
    } catch (failure: unknown) {
      setError(visitErrorKey(failure));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <VisitPopupFrame title={label} description={t(reopening ? "lifecycle.reopenConfirm" : "lifecycle.completeConfirm")} busy={busy} onClose={onClose}>
    <form onSubmit={(event) => void submit(event)} aria-busy={busy} className="space-y-4">
      {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
        <Button type="submit" disabled={busy}>{busy ? t("actions.saving") : label}</Button>
      </div>
    </form>
  </VisitPopupFrame>;
}
