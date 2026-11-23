import { useTranslation } from "react-i18next";
import { useDocuments } from "../hooks/useDocuments";
import type { DocumentMetadata } from "../sdk/documentsTypes";
import DocumentPopup from "./DocumentPopup";

export default function DeleteDocumentPopup({ record, onClose, onDeleted }: {
  record: DocumentMetadata; onClose: () => void; onDeleted?: () => void;
}) {
  const { t } = useTranslation("documents");
  const { deleteDocument } = useDocuments();
  const name = record.fileName?.trim() || t("documentId", { id: record.documentId });
  return <DocumentPopup deleting title={t("actions.delete")} description={t("delete.description", { name, id: record.documentId })}
    onClose={onClose} onSuccess={onDeleted} submit={() => deleteDocument(record.documentId)} />;
}
