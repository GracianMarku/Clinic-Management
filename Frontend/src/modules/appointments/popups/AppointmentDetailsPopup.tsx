import { Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { doctorName, patientName } from "../appointmentUtils";
import AppointmentStatusBadge from "../components/AppointmentStatusBadge";
import type { Appointment } from "../types";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function AppointmentDetailsPopup({ appointment, onClose, onEdit }: { appointment: Appointment | null; onClose: () => void; onEdit: (appointment: Appointment) => void }) {
  const { t, i18n } = useTranslation("appointments");
  const dateTimes = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "long", timeStyle: "short", hour12: false });
  return <AppointmentPopupFrame open={!!appointment} onClose={onClose} title={t("details.title")}>
    {appointment && <>
      <p className="mb-5 text-xs text-slate-500">{t("fields.id")}: {appointment.id}</p>
      <dl className="grid gap-5 sm:grid-cols-2">
        {[{ field: "patient", value: patientName(appointment.patientId) }, { field: "doctor", value: doctorName(appointment.doctorId) }, { field: "startTime", value: dateTimes.format(new Date(appointment.startTime)) }, { field: "endTime", value: dateTimes.format(new Date(appointment.endTime)) }, { field: "reason", value: appointment.reason }, { field: "notes", value: appointment.notes }].map(({ field, value }) => <div key={field} className={field === "reason" || field === "notes" ? "min-w-0 sm:col-span-2" : "min-w-0"}><dt className="text-xs text-slate-500">{t(`fields.${field}`)}</dt><dd className="mt-1.5 text-sm break-words whitespace-pre-wrap text-slate-800">{value || t("details.notProvided")}</dd></div>)}
        <div><dt className="mb-2 text-xs text-slate-500">{t("fields.status")}</dt><dd><AppointmentStatusBadge status={appointment.status} /></dd></div>
      </dl>
      <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="outline" size="lg" onClick={onClose}>{t("actions.close")}</Button><Button size="lg" onClick={() => onEdit(appointment)}><Pencil aria-hidden="true" />{t("actions.edit")}</Button></div>
    </>}
  </AppointmentPopupFrame>;
}
