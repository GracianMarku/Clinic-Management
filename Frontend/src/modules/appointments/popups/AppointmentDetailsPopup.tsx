import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { appointmentDate, canMarkNoShow, canReschedule, doctorName, patientName } from "../appointmentUtils";
import AppointmentStatusBadge from "../components/AppointmentStatusBadge";
import AppointmentWorkflowAction from "../components/AppointmentWorkflowAction";
import type { Appointment, AppointmentStatusAction } from "../sdk/appointmentsTypes";
import { appointmentErrorKey } from "../sdk/appointmentsApi";
import { useAppointments } from "../hooks/useAppointments";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function AppointmentDetailsPopup({ appointmentId, onClose, onEdit, onDelete, onTransition }: {
  appointmentId: number; onClose: () => void;
  onEdit: (appointment: Appointment) => void;
  onDelete: (appointment: Appointment) => void;
  onTransition: (appointment: Appointment, action: AppointmentStatusAction) => void;
}) {
  const can = usePermissions();
  const { t, i18n } = useTranslation("appointments");
  const { patients, getAppointment, doctorsQuery } = useAppointments();
  const doctorFallback = t(doctorsQuery.isPending ? "references.doctorsLoading" : "references.doctorUnavailable");
  const validId = Number.isInteger(appointmentId) && appointmentId > 0 && appointmentId <= 2147483647;
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(validId);
  const [error, setError] = useState<string | null>(validId ? null : "errors.invalidId");
  const [attempt, setAttempt] = useState(0);
  
  useEffect(() => {
    if (!validId) return;
    const request = new AbortController();
    void getAppointment(appointmentId, request.signal).then((data) => {
      if (!request.signal.aborted) setAppointment(data);
    }).catch((err: unknown) => {
      if (!request.signal.aborted) setError(appointmentErrorKey(err));
    }).finally(() => {
      if (!request.signal.aborted) setLoading(false);
    });
    return () => request.abort();
  }, [appointmentId, validId, getAppointment, attempt]);

  const dateTimes = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "long", timeStyle: "short", hour12: false });
  return <AppointmentPopupFrame open onClose={onClose} title={t("details.title")} description={t("details.description", { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone })}>
    {loading ? <p role="status" className="text-sm text-slate-500">{t("loading")}</p> : error ?
      <div role="alert" className="space-y-3"><p className="text-sm text-destructive">{t(error)}</p>{validId && <Button variant="outline" onClick={() => { setError(null); setLoading(true); setAttempt((value) => value + 1); }}>{t("actions.retry")}</Button>}</div> : appointment && <>
      <p className="mb-5 text-xs text-slate-500">{t("fields.id")}: {appointment.appointmentId}</p>
      <dl className="grid gap-5 sm:grid-cols-2">
        {[{ field: "patient", value: patientName(appointment.patientId, patients) }, { field: "doctor", value: doctorName(appointment, doctorsQuery.data) ?? doctorFallback }, { field: "startTime", value: dateTimes.format(appointmentDate(appointment.startTime)) }, { field: "endTime", value: dateTimes.format(appointmentDate(appointment.endTime)) }, { field: "reason", value: appointment.reason }, { field: "notes", value: appointment.notes }].filter(({ field }) => (field !== "notes" && field !== "reason") || (can("appointments.notes.read") && (can("clinical.manageAny") || patients.some(({ patientId }) => patientId === appointment.patientId)))).map(({ field, value }) => <div key={field} className={field === "reason" || field === "notes" ? "min-w-0 sm:col-span-2" : "min-w-0"}><dt className="text-xs text-slate-500">{t(`fields.${field}`)}</dt><dd className="mt-1.5 text-sm break-words whitespace-pre-wrap text-slate-800">{value || t("details.notProvided")}</dd></div>)}
        <div><dt className="mb-2 text-xs text-slate-500">{t("fields.status")}</dt><dd><AppointmentStatusBadge status={appointment.status} /></dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <Button variant="outline" size="lg" onClick={onClose}>{t("actions.close")}</Button>
        <AppointmentWorkflowAction appointment={appointment} onCheckIn={(record) => onTransition(record, "check-in")} />
        {canMarkNoShow(appointment) && can("appointments.noShow") &&
          <Button variant="outline" onClick={() => onTransition(appointment, "no-show")}>{t("transitions.no-show.action")}</Button>}
        {canReschedule(appointment) && can("appointments.cancel") &&
          <Button variant="outline" onClick={() => onTransition(appointment, "cancel")}>{t("transitions.cancel.action")}</Button>}
        {appointment.visitId === null && can("appointments.delete") &&
          <Button variant="outline" size="lg" onClick={() => onDelete(appointment)}><Trash2 aria-hidden="true" />{t("actions.delete")}</Button>}
        {can("appointments.update") && (canReschedule(appointment) || can("appointments.notes.write")) &&
          <Button size="lg" onClick={() => onEdit(appointment)}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>}
      </div>
    </>}
  </AppointmentPopupFrame>;
}
