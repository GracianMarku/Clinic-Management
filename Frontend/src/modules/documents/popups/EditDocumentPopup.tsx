import { useTranslation } from "react-i18next";
import DocumentFeedback from "../components/DocumentFeedback";
import DocumentForm from "../components/DocumentForm";
import { useDocument } from "../hooks/useDocuments";
import DocumentPopup from "./DocumentPopup";

export default function EditDocumentPopup({ id, onClose }: { id: number; onClose: () => void }) {
  const { t } = useTranslation("documents");
  const document = useDocument(id);
  if (document.data && !document.isError) return <DocumentForm record={document.data} onClose={onClose} />;
  return <DocumentPopup title={t("actions.edit")} description={t("form.editDescription")} onClose={onClose}>
    <DocumentFeedback query={document} />
  </DocumentPopup>;
}
