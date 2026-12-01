import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useTranslation } from "react-i18next";
import { CalendarDays } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { Appointment } from "../../appointments/sdk/appointmentsTypes";
import { AppointmentStatus } from "../../appointments/sdk/appointmentsTypes";
import { useDoctors } from "../../users/hooks/useUsers";

export default function UpcomingAppointments({ entries, status, patientNames, retry }: {
  entries: { appointment: Appointment; start: Date }[];
  status: "loading" | "error" | "ready";
  patientNames?: ReadonlyMap<number, string>;
  retry: () => void;
}) {
  const can = usePermissions();
  const { t, i18n } = useTranslation("dashboard");
  const doctors = useDoctors();
  const doctorFallback = t(doctors.isPending ? "appointments:references.doctorsLoading" : "appointments:references.doctorUnavailable");
  const doctorNames = new Map(doctors.data?.flatMap(({ id, fullName }) => {
    const name = fullName.trim();
    return name && name !== id ? [[id, name] as const] : [];
  }));
  const upcomingAppointments = entries.slice(0, 5);
  const dateFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "numeric", month: "short", year: "numeric",
  });
  const timeFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage, { hour: "numeric", minute: "2-digit" });
  return (
    <section aria-labelledby="appointments-heading" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <CalendarDays className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
        <div>
          <h2 id="appointments-heading" className="text-base font-semibold text-slate-900">{t("appointments.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("appointments.subtitle")}</p>
        </div>
        <Link to="/appointments" className="ml-auto text-xs font-medium text-primary hover:underline">{t("appointments.open")}</Link>
      </div>
      {status === "loading" ? <p role="status" className="px-6 py-4 text-sm text-slate-500">{t("state.loading")}</p>
        : status === "error" ? <div className="space-y-2 px-6 py-4 text-sm text-slate-600"><p role="alert">{t("state.error")}</p><Button variant="outline" size="sm" onClick={retry}>{t("state.retry")}</Button></div>
        : entries.length === 0 ? <p className="px-6 py-4 text-sm text-slate-500">{t("appointments.empty")}</p> : <>
      <div role="region" aria-label={t("appointments.tableLabel")} tabIndex={0} className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700">
        <table className="w-full min-w-160 text-left text-sm">
          <caption className="sr-only">{t("appointments.caption")}</caption>
          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
            <tr>
              {["patient", "dateTime", "doctor", "status"].map((heading) => <th key={heading} scope="col" className="px-6 py-3 font-medium">{t(`appointments.columns.${heading}`)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {upcomingAppointments.map(({ appointment, start }) => (
              <tr key={appointment.appointmentId} className="hover:bg-slate-50/70">
                <th scope="row" className="px-6 py-4 font-normal">
                  <p className="font-medium text-slate-800">{patientNames?.get(appointment.patientId) ?? t("appointments.patientId", { id: appointment.patientId })}</p>
                  {can("appointments.notes.read") && (can("clinical.manageAny") || patientNames?.has(appointment.patientId)) && appointment.reason && <p className="mt-1 wrap-anywhere text-xs text-slate-500">{appointment.reason}</p>}
                </th>
                <td className="px-6 py-4 whitespace-nowrap">
                  <time dateTime={start.toISOString()}>
                    <span className="block text-slate-700">{dateFormatter.format(start)}</span>
                    <span className="mt-1 block text-xs text-slate-500 tabular-nums">{timeFormatter.format(start)}</span>
                  </time>
                </td>
                <td className="px-6 py-4 text-slate-600 wrap-anywhere">{doctorNames.get(appointment.doctorId) ?? doctorFallback}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${appointment.status === AppointmentStatus.CheckedIn ? "border-blue-100 bg-blue-50 text-blue-800" : "border-teal-100 bg-teal-50 text-teal-800"}`}>
                    <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                    {t(`appointments:statuses.${appointment.status}`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-6 py-3 text-xs text-slate-500">{t("appointments.summary", { count: upcomingAppointments.length, total: entries.length })}</p>
      </>}
    </section>
  );
}
