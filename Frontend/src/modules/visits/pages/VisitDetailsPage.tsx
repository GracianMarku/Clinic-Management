import { useCanManageClinicalRecord } from "@/modules/auth/hooks/usePermissions";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useCallback, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { getAppointment } from "../../appointments/sdk/appointmentsApi";
import { useVisitResource, useVisits } from "../hooks/useVisits";
import DeleteVisitPopup from "../popups/DeleteVisitPopup";
import EditVisitPopup from "../popups/EditVisitPopup";
import VisitStatusPopup from "../popups/VisitStatusPopup";
import { getVisit, getVisitDocuments, getVisitPrescriptions } from "../sdk/visitsApi";
import { canDeleteVisit, clinicalKeys, formatVisitDate, isVisitId, vitalKeys } from "../visitUtils";

function DetailsSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="font-semibold tracking-tight">{title}</h2>{children}
  </section>;
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0 space-y-1"><dt className="text-xs font-medium text-slate-500">{label}</dt><dd className="text-sm wrap-anywhere whitespace-pre-wrap text-slate-800">{children}</dd></div>;
}

function ResourceFeedback({ isLoading, error, refresh }: { isLoading: boolean; error?: string; refresh: () => void }) {
  const { t } = useTranslation("visits");
  if (isLoading) return <p role="status" className="text-sm text-slate-500">{t("loading")}</p>;
  return error ? <div role="alert" className="space-y-2 text-sm text-destructive"><p>{t(error)}</p><Button variant="outline" onClick={refresh}>{t("actions.retry")}</Button></div> : null;
}

function VisitAppointment({ id }: { id: number }) {
  const { t, i18n } = useTranslation("visits");
  const load = useCallback((signal: AbortSignal) => getAppointment(id, signal), [id]);
  const appointment = useVisitResource(load);
  return <>
    <ResourceFeedback {...appointment} />
    {appointment.data && !appointment.error && <dl className="grid gap-4 sm:grid-cols-2">
      <DetailField label={t("fields.appointmentId")}>{t("appointmentId", { id })}</DetailField>
      <DetailField label={t("details.appointmentTime")}>{formatVisitDate(appointment.data.startTime, i18n.language, t("notProvided"))}</DetailField>
      <DetailField label={t("fields.status")}>{t(`appointments:statuses.${appointment.data.status}`)}</DetailField>
    </dl>}
  </>;
}

function RelatedRecords({ id }: { id: number }) {
  const { t, i18n } = useTranslation("visits");
  const loadPrescriptions = useCallback((signal: AbortSignal) => getVisitPrescriptions(id, signal), [id]);
  const loadDocuments = useCallback((signal: AbortSignal) => getVisitDocuments(id, signal), [id]);
  const prescriptions = useVisitResource(loadPrescriptions);
  const documents = useVisitResource(loadDocuments);
  const date = (value: string) => formatVisitDate(value, i18n.language, t("notProvided"));
  const numbers = new Intl.NumberFormat(i18n.language);

  return <div className="grid gap-4 xl:grid-cols-2">
    <DetailsSection title={t("sections.prescriptions")}>
      <ResourceFeedback {...prescriptions} />
      {!prescriptions.error && !prescriptions.isLoading && (prescriptions.data?.length ? <ul className="divide-y divide-slate-100">
        {prescriptions.data.map((item) => <li key={item.prescriptionId} className="space-y-1 py-3 text-sm">
          <p className="font-medium">{t("details.prescriptionId", { id: item.prescriptionId })}</p>
          <p className="text-xs text-slate-500"><time dateTime={item.date}>{date(item.date)}</time></p>
          {item.notes && <p className="wrap-anywhere whitespace-pre-wrap text-slate-700">{item.notes}</p>}
          <p className="text-xs text-slate-500">{t(item.releasedAt ? "prescriptions:release.released" : "prescriptions:release.unreleased")}</p>
        </li>)}
      </ul> : <p className="text-sm text-slate-500">{t("details.noPrescriptions")}</p>)}
    </DetailsSection>
    <DetailsSection title={t("sections.documents")}>
      <ResourceFeedback {...documents} />
      {!documents.error && !documents.isLoading && (documents.data?.length ? <ul className="divide-y divide-slate-100">
        {documents.data.map((item) => <li key={item.documentId} className="space-y-1 py-3 text-sm">
          <p className="wrap-anywhere font-medium">{item.fileName}</p>
          <p className="wrap-anywhere text-xs text-slate-500">{item.type} · {item.contentType} · {t("details.bytes", { size: numbers.format(item.sizeBytes) })} · <time dateTime={item.uploadedAt}>{date(item.uploadedAt)}</time></p>
          {item.description && <p className="wrap-anywhere whitespace-pre-wrap text-slate-700">{item.description}</p>}
        </li>)}
      </ul> : <p className="text-sm text-slate-500">{t("details.noDocuments")}</p>)}
    </DetailsSection>
  </div>;
}

function VisitDetails({ id }: { id: number }) {
  const { t, i18n } = useTranslation("visits");
  const canManage = useCanManageClinicalRecord();
  const { patients, doctorsQuery, notice } = useVisits();
  const navigate = useNavigate();
  const load = useCallback((signal: AbortSignal) => getVisit(id, signal), [id]);
  const resource = useVisitResource(load);
  const [dialog, setDialog] = useState<"edit" | "delete" | "status">();
  const [savedHere, setSavedHere] = useState(false);
  const visit = resource.data;
  const patientName = visit && patients.data?.get(visit.patientId);
  const doctorName = doctorsQuery.data?.find((doctor) => doctor.id === visit?.doctorId)?.fullName;
  const display = (value: string | number | null) => value ?? t("notProvided");
  const close = () => setDialog(undefined);
  function refreshVisit() {
    setSavedHere(true);
    resource.refresh();
  }

  return <>
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("details.title", { id })}</h1><p className="mt-1 text-sm text-slate-500">{t("details.description")}</p></div>
      {visit && !resource.isLoading && !resource.error && <div className="flex flex-wrap gap-2">
        {canManage("visits.update", visit.doctorId) && <Button size="lg" onClick={() => setDialog("status")}>{t(visit.status === "Draft" ? "actions.complete" : "actions.reopen")}</Button>}
        {canManage("visits.update", visit.doctorId) && <Button size="lg" variant="outline" onClick={() => setDialog("edit")}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>}
        {canDeleteVisit(visit) && canManage("visits.delete", visit.doctorId) && <Button size="lg" variant="destructive" onClick={() => setDialog("delete")}><Trash2 aria-hidden="true" />{t("actions.delete")}</Button>}
      </div>}
    </div>
    {savedHere && notice === "feedback.updated" && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    <ResourceFeedback {...resource} />
    {visit && <>
      <div className="grid gap-4 xl:grid-cols-2">
        <DetailsSection title={t("sections.summary")}>
          <dl className="grid gap-4 sm:grid-cols-2">
            <DetailField label={t("fields.patientId")}>{patientName
              ? <Link to={`/patients/${visit.patientId}`} className="font-medium text-primary underline-offset-4 hover:underline">{patientName}</Link>
              : t("patientId", { id: visit.patientId })}</DetailField>
            <DetailField label={t("fields.doctorId")}>{doctorName ?? t(doctorsQuery.isPending ? "references.doctorsLoading" : "references.doctorUnavailable")}</DetailField>
            <DetailField label={t("fields.visitDate")}><time dateTime={visit.visitDate}>{formatVisitDate(visit.visitDate, i18n.language, t("notProvided"))}</time></DetailField>
            <DetailField label={t("fields.status")}>{t(`status.${visit.status}`)}</DetailField>
          </dl>
        </DetailsSection>
        <DetailsSection title={t("sections.appointment")}>
          {visit.appointmentId === null ? <p className="text-sm text-slate-500">{t("details.noAppointment")}</p> : canManage("appointments.read", visit.doctorId) ? <VisitAppointment key={`${visit.appointmentId}-${visit.status}`} id={visit.appointmentId} /> : <p className="text-sm text-slate-500">{t("references.appointmentRestricted")}</p>}
        </DetailsSection>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <DetailsSection title={t("sections.clinical")}><dl className="grid gap-4 sm:grid-cols-2">
          {clinicalKeys.map((field) => <DetailField key={field} label={t(`fields.${field}`)}>{display(visit[field])}</DetailField>)}
        </dl></DetailsSection>
        <DetailsSection title={t("sections.vitals")}><dl className="grid gap-4 sm:grid-cols-2">
          <DetailField label={t("fields.bloodPressure")}>{display(visit.bloodPressure)}</DetailField>
          {vitalKeys.map((field) => <DetailField key={field} label={t(`fields.${field}`)}>{visit[field] === null ? t("notProvided") : new Intl.NumberFormat(i18n.language).format(visit[field])}</DetailField>)}
        </dl></DetailsSection>
      </div>
      <RelatedRecords key={visit.status} id={visit.visitId} />
      {dialog === "edit" && <EditVisitPopup visit={visit} onClose={close} onSaved={refreshVisit} />}
      {dialog === "status" && <VisitStatusPopup visit={visit} onClose={close} onSaved={refreshVisit} />}
      {dialog === "delete" && <DeleteVisitPopup id={visit.visitId} onClose={close} onDeleted={() => navigate("/visits", { replace: true })} />}
    </>}
  </>;
}

export default function VisitDetailsPage() {
  const { t } = useTranslation("visits");
  const { id: routeId } = useParams();
  const id = routeId && /^\d+$/.test(routeId) ? Number(routeId) : 0;
  return <div className="space-y-6">
    <Button variant="outline" nativeButton={false} render={<Link to="/visits" />}><ArrowLeft aria-hidden="true" />{t("actions.back")}</Button>
    {isVisitId(id) ? <VisitDetails key={id} id={id} /> : <h1 className="text-2xl font-semibold">{t("errors.notFound")}</h1>}
  </div>;
}
