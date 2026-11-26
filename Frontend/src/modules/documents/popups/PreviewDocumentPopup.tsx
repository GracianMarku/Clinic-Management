import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import DocumentFeedback from "../components/DocumentFeedback";
import { documentFileKind } from "../documentUtils";
import { useDocumentPreview } from "../hooks/useDocuments";
import type { DocumentMetadata } from "../sdk/documentsTypes";
import DocumentPopup from "./DocumentPopup";

function PreviewFile({ blob, name }: { blob: Blob; name: string }) {
  const { t } = useTranslation("documents");
  const attachFile = useCallback((element: HTMLIFrameElement | HTMLImageElement | null) => {
    if (!element) return;
    const url = URL.createObjectURL(blob);
    element.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  const kind = documentFileKind(blob.type);
  if (!blob.size || kind === "other") return <p role="alert" className="text-sm text-destructive">{t("preview.unsupported")}</p>;
  return kind === "pdf"
    ? <iframe ref={attachFile} title={name} className="h-[65dvh] w-full rounded-lg border border-slate-200" />
    : <img ref={attachFile} alt={name} className="mx-auto max-h-[65dvh] max-w-full rounded-lg object-contain" />;
}

export default function PreviewDocumentPopup({ record, onClose }: { record: DocumentMetadata; onClose: () => void }) {
  const { t } = useTranslation("documents");
  const preview = useDocumentPreview(record.documentId);
  const name = record.fileName?.trim() || t("unnamedFile");
  return <DocumentPopup title={t("actions.preview")} description={name} onClose={onClose} wide>
    <DocumentFeedback query={preview} loadingKey="preview.loading" errorKey="preview.error" />
    {preview.data && !preview.isError && <PreviewFile blob={preview.data} name={name} />}
  </DocumentPopup>;
}
