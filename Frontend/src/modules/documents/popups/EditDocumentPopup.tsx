import { useTranslation } from "react-i18next";
import DocumentForm from "../components/DocumentForm";
import { readDocumentForm } from "../documentUtils";
import { useDocuments } from "../hooks/useDocuments";
import type { DocumentMetadata } from "../sdk/documentsTypes";
import DocumentPopup from "./DocumentPopup";

export default function EditDocumentPopup({ record, onClose, onSaved }: {
  record: DocumentMetadata; onClose: () => void; onSaved?: () => void;
}) {
  const { t } = useTranslation("documents");
  const { updateDocument } = useDocuments();
  return <DocumentPopup title={t("actions.edit")} description={t("form.description")} onClose={onClose} onSuccess={onSaved}
    submit={async (fields) => { await updateDocument(record.documentId, readDocumentForm(fields)); }}>
    <DocumentForm record={record} />
  </DocumentPopup>;
}
