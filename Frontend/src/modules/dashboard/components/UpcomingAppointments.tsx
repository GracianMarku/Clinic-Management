import { useTranslation } from "react-i18next";
import { CalendarDays } from "lucide-react";
import { upcomingAppointments, upcomingAppointmentTotal, type AppointmentStatus } from "../data/dashboardData";

const statusStyles: Record<AppointmentStatus, string> = {
  confirmed: "border-teal-100 bg-teal-50 text-teal-800",
  pending: "border-amber-100 bg-amber-50 text-amber-800",
  checkedIn: "border-blue-100 bg-blue-50 text-blue-800",
};

export default function UpcomingAppointments() {
  const { t, i18n } = useTranslation("dashboard");
  const dateFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  return (
    <section aria-labelledby="appointments-heading" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <CalendarDays className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
        <div>
          <h2 id="appointments-heading" className="text-base font-semibold text-slate-900">{t("appointments.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("appointments.subtitle")}</p>
        </div>
      </div>
      <div role="region" aria-label={t("appointments.tableLabel")} tabIndex={0} className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700">
        <table className="w-full min-w-160 text-left text-sm">
          <caption className="sr-only">{t("appointments.caption")}</caption>
          <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
            <tr>
              {["patient", "dateTime", "doctor", "status"].map((heading) => <th key={heading} scope="col" className="px-6 py-3 font-medium">{t(`appointments.columns.${heading}`)}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {upcomingAppointments.map((appointment) => (
              <tr key={appointment.id} className="hover:bg-slate-50/70">
                <th scope="row" className="px-6 py-4 font-normal">
                  <p className="font-medium text-slate-800">{appointment.patient}</p>
                  <p className="mt-1 text-xs text-slate-500">{t(`appointments.reasons.${appointment.reason}`)}</p>
                </th>
                <td className="px-6 py-4 whitespace-nowrap">
                  <time dateTime={`${appointment.date}T${appointment.time}`}>
                    <span className="block text-slate-700">{dateFormatter.format(new Date(appointment.date))}</span>
                    <span className="mt-1 block text-xs text-slate-500 tabular-nums">{appointment.time}</span>
                  </time>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-slate-600">{appointment.doctor}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${statusStyles[appointment.status]}`}>
                    <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                    {t(`appointments.statuses.${appointment.status}`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 px-6 py-3 text-xs text-slate-500">{t("appointments.summary", { count: upcomingAppointments.length, total: upcomingAppointmentTotal })}</p>
    </section>
  );
}
