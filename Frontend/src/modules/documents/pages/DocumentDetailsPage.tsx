import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import DocumentFeedback from "../components/DocumentFeedback";
import { formatUploadDate, isDocumentType, parseDocumentId } from "../documentUtils";
import { useDocumentResource, useDocuments } from "../hooks/useDocuments";
import DeleteDocumentPopup from "../popups/DeleteDocumentPopup";
import EditDocumentPopup from "../popups/EditDocumentPopup";
import { getDocument } from "../sdk/documentsApi";

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 text-sm wrap-anywhere whitespace-pre-wrap">{children}</dd></div>;
}

function DocumentDetails({ id }: { id: number }) {
  const { t, i18n } = useTranslation("documents");
  const { visits, patients, notice } = useDocuments();
  const navigate = useNavigate();
  const load = useCallback((signal: AbortSignal) => getDocument(id, signal), [id]);
  const resource = useDocumentResource(load);
  const [popup, setPopup] = useState<"edit" | "delete">();
  const close = () => setPopup(undefined);
  const record = resource.data;
  const patientId = record && visits.data?.get(record.visitId)?.patientId;
  const unavailable = t("unavailable");
  const format = new Intl.NumberFormat(i18n.language, { style: "unit", unit: "byte" });
  return <>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><h1 className="text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">{record?.fileName?.trim() || t("documentId", { id })}</h1><p className="mt-1 text-sm text-slate-500">{t("details.description")}</p></div>
      {record && !resource.loading && <div className="flex flex-wrap gap-2">
        <Button size="lg" variant="outline" onClick={() => setPopup("edit")}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>
        <Button size="lg" variant="destructive" onClick={() => setPopup("delete")}><Trash2 aria-hidden="true" />{t("actions.delete")}</Button>
      </div>}
    </div>
    {notice && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    <DocumentFeedback {...resource} />
    {record && <>
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">{t("details.summary")}</h2>
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Detail label={t("fields.id")}>{record.documentId}</Detail>
          <Detail label={t("fields.visit")}><Link to={"/visits/" + record.visitId} className="text-primary hover:underline">{t("visitId", { id: record.visitId })}</Link></Detail>
          <Detail label={t("fields.patient")}>{patientId === undefined ? unavailable :
            <Link to={"/patients/" + patientId} className="text-primary hover:underline">{patients.data?.get(patientId) ?? t("patientId", { id: patientId })}</Link>}</Detail>
          <Detail label={t("fields.type")}>{isDocumentType(record.type) ? t("types." + record.type) : unavailable}</Detail>
          <Detail label={t("fields.uploadedAt")}>{formatUploadDate(record.uploadedAt, i18n.language, unavailable)}</Detail>
          <Detail label={t("fields.contentType")}>{record.contentType || unavailable}</Detail>
          <Detail label={t("fields.size")}>{Number.isInteger(record.sizeBytes) && record.sizeBytes >= 0 && record.fileName?.trim() ? format.format(record.sizeBytes) : unavailable}</Detail>
          <Detail label={t("fields.description")}>{record.description || t("notProvided")}</Detail>
        </dl>
        {([[visits, "references.visits"], [patients, "references.patients"]] as const).map(([reference, label]) =>
          reference.error && <div key={label} className="space-y-2 text-sm"><p>{t(label)}</p><DocumentFeedback {...reference} /></div>)}
        <p className="border-t border-slate-100 pt-4 text-sm text-slate-500">{t("details.filesUnavailable")}</p>
      </section>
      {popup === "edit" && <EditDocumentPopup record={record} onClose={close} onSaved={resource.refresh} />}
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
