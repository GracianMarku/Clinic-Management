import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useDocuments } from "../hooks/useDocuments";
import { documentErrorKey } from "../sdk/documentsApi";
import type { DocumentMetadata } from "../sdk/documentsTypes";
import DocumentPopup from "./DocumentPopup";

export default function DeleteDocumentPopup({ record, onClose, onDeleted }: {
  record: DocumentMetadata; onClose: () => void; onDeleted?: () => void;
}) {
  const { t } = useTranslation("documents");
  const { deleteDocument } = useDocuments();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function remove() {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await deleteDocument(record.documentId);
      onClose();
      onDeleted?.();
    } catch (failure) {
      setError(documentErrorKey(failure));
      setBusy(false);
    }
  }

  const name = record.fileName?.trim() || t("unnamedFile");
  return <DocumentPopup title={t("actions.delete")} description={t("delete.description", { name })} busy={busy} onClose={onClose}>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(error)}</p>}
    <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
      <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
      <Button type="button" variant="destructive" disabled={busy} onClick={() => void remove()}>{t(busy ? "actions.deleting" : "actions.delete")}</Button>
    </div>
  </DocumentPopup>;
}
