import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { ArrowLeft, Eye, Pencil, ScanLine, Trash2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import DocumentDownloadButton from "../components/DocumentDownloadButton";
import DocumentFeedback from "../components/DocumentFeedback";
import type { DocumentAction } from "../components/DocumentsCards";
import { canAnalyzeDocument, documentTypeName, formatFileSize, formatUploadDate, parseDocumentId } from "../documentUtils";
import { useDocument, useDocuments } from "../hooks/useDocuments";
import DocumentAnalysisPopup from "../popups/DocumentAnalysisPopup";
import DeleteDocumentPopup from "../popups/DeleteDocumentPopup";
import EditDocumentPopup from "../popups/EditDocumentPopup";
import PreviewDocumentPopup from "../popups/PreviewDocumentPopup";

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 text-sm wrap-anywhere whitespace-pre-wrap">{children}</dd></div>;
}

function DocumentDetails({ id }: { id: number }) {
  const can = usePermissions();
  const { t, i18n } = useTranslation("documents");
  const { notice } = useDocuments();
  const navigate = useNavigate();
  const document = useDocument(id);
  const [popup, setPopup] = useState<DocumentAction>();
  const close = () => setPopup(undefined);
  const record = document.data;
  const category = documentTypeName(record?.type);
  const unavailable = t("unavailable");
  return <>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><h1 className="text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">{record?.fileName?.trim() || t("details.title")}</h1>
        <p className="mt-1 text-sm text-slate-500">{t("details.description")}</p></div>
      {record && <div className="flex flex-wrap items-start gap-2">
        {can("documents.preview") && <Button variant="outline" onClick={() => setPopup("preview")}><Eye aria-hidden="true" />{t("actions.preview")}</Button>}
        {can("documents.analyze") && canAnalyzeDocument(record) &&
          <Button onClick={() => setPopup("analyze")}><ScanLine aria-hidden="true" />{t("analysis.action")}</Button>}
        {can("documents.download") && <DocumentDownloadButton record={record} />}
        {can("documents.update") && <Button variant="outline" onClick={() => setPopup("edit")}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>}
        {can("documents.delete") && <Button variant="destructive" onClick={() => setPopup("delete")}><Trash2 aria-hidden="true" />{t("actions.delete")}</Button>}
      </div>}
    </div>
    {notice && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    <DocumentFeedback query={document} />
    {record && <>
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">{t("details.summary")}</h2>
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Detail label={t("fields.patient")}>{record.patientFullName?.trim() || t("patientNameUnavailable")}</Detail>
          <Detail label={t("fields.visit")}>{record.visitId === null ? t("form.noVisit") :
            <Link to={`/visits/${record.visitId}`} className="text-primary hover:underline">{t("actions.viewVisit")}</Link>}</Detail>
          <Detail label={t("fields.type")}>{category ? t("types." + category) : unavailable}</Detail>
          <Detail label={t("fields.uploadedAt")}>{formatUploadDate(record.uploadedAt, i18n.language, unavailable)}</Detail>
          <Detail label={t("fields.contentType")}>{record.contentType || unavailable}</Detail>
          <Detail label={t("fields.size")}>{formatFileSize(record.sizeBytes, i18n.language, unavailable)}</Detail>
          <Detail label={t("fields.description")}>{record.description || t("notProvided")}</Detail>
        </dl>
      </section>
      {popup === "preview" && <PreviewDocumentPopup record={record} onClose={close} />}
      {popup === "analyze" && <DocumentAnalysisPopup record={record} onClose={close} />}
      {popup === "edit" && <EditDocumentPopup id={id} onClose={close} />}
      {popup === "delete" && <DeleteDocumentPopup record={record} onClose={close} onDeleted={() => navigate("/documents", { replace: true })} />}
    </>}
  </>;
}

export default function DocumentDetailsPage() {
  const { t } = useTranslation("documents");
  const id = parseDocumentId(useParams().id);
  return <div className="space-y-6">
    <Button variant="outline" nativeButton={false} render={<Link to="/documents" />}><ArrowLeft aria-hidden="true" />{t("actions.back")}</Button>
    {id !== null ? <DocumentDetails key={id} id={id} /> : <h1 className="text-2xl font-semibold">{t("errors.notFound")}</h1>}
  </div>;
}
