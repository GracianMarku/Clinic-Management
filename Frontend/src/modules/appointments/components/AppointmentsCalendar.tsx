import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { appointmentDate, calendarDays, dateKey, doctorName, patientName } from "../appointmentUtils";
import { useAppointments } from "../hooks/useAppointments";
import type { Appointment } from "../sdk/appointmentsTypes";
import AppointmentStatusBadge from "./AppointmentStatusBadge";

interface Props {
  appointments: Appointment[];
  selectedDate: string;
  today: string;
  onSelectDate: (date: string) => void;
  onDetails: (appointment: Appointment) => void;
}
export default function AppointmentsCalendar({ appointments, selectedDate, today, onSelectDate, onDetails }: Props) {
  const { t, i18n } = useTranslation("appointments");
  const { patients, doctorsQuery } = useAppointments();
  const doctorFallback = t(doctorsQuery.isPending ? "references.doctorsLoading" : "references.doctorUnavailable");
  const locale = i18n.resolvedLanguage;
  const month = selectedDate.slice(0, 7);
  const days = calendarDays(month);
  const dates = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" });
  const monthLabel = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(`${month}-01T12:00:00`));
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2020, 5, 1 + i));
  const selected = appointments.filter((a) => dateKey(appointmentDate(a.startTime)) === selectedDate);
  const times = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hour12: false });
  function moveMonth(offset: number) {
    const date = new Date(`${month}-01T12:00:00`);
    date.setMonth(date.getMonth() + offset);
    onSelectDate(dateKey(date));
  }
  return <div className="grid min-w-0 gap-6 p-4 sm:p-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
    <section aria-label={t("calendar.label")} className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold capitalize" aria-live="polite">{monthLabel}</h2>
        <div className="flex items-center gap-1"><Button variant="outline" size="icon-lg" onClick={() => moveMonth(-1)} aria-label={t("calendar.previous")}><ArrowLeft aria-hidden="true" /></Button><Button variant="ghost" size="lg" onClick={() => onSelectDate(today)}>{t("calendar.today")}</Button><Button variant="outline" size="icon-lg" onClick={() => moveMonth(1)} aria-label={t("calendar.next")}><ArrowRight aria-hidden="true" /></Button></div>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-1 text-center">
        <caption className="sr-only">{t("calendar.caption", { month: monthLabel })}</caption>
        <thead><tr>{weekdays.map((day) => <th key={day.getDay()} scope="col" className="pb-2 text-xs font-medium text-slate-500"><abbr className="no-underline" title={new Intl.DateTimeFormat(locale, { weekday: "long" }).format(day)}>{new Intl.DateTimeFormat(locale, { weekday: "short" }).format(day)}</abbr></th>)}</tr></thead>
        <tbody>{Array.from({ length: 6 }, (_, week) => <tr key={week}>
          {days.slice(week * 7, week * 7 + 7).map((day) => {
            const count = appointments.filter((a) => dateKey(appointmentDate(a.startTime)) === day).length;
            const isSelected = selectedDate === day;
            return <td key={day} className="p-0">
              <button type="button" onClick={() => onSelectDate(day)} aria-pressed={isSelected} aria-current={day === today ? "date" : undefined} aria-label={t("calendar.dayLabel", { date: dates.format(new Date(`${day}T12:00:00`)), count })} className={`flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-lg border text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:min-h-18 ${isSelected ? "border-teal-700 bg-teal-700 text-white" : day.slice(0, 7) !== month ? "border-transparent text-slate-400 hover:bg-slate-100" : day === today ? "border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100" : "border-slate-100 text-slate-700 hover:bg-slate-100"}`}>
                <span>{new Intl.NumberFormat(locale).format(Number(day.slice(-2)))}</span>
                <span aria-hidden="true" className={`size-1.5 rounded-full ${count ? isSelected ? "bg-white" : "bg-teal-600" : "bg-transparent"}`} />
              </button>
            </td>;
          })}
        </tr>)}</tbody>
      </table>
      <p className="mt-3 text-xs leading-5 text-slate-500">{t("calendar.hint")}</p>
    </section>
    <section aria-labelledby="selected-day-heading" className="min-w-0 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
      <h2 id="selected-day-heading" className="text-sm font-semibold">{dates.format(new Date(`${selectedDate}T12:00:00`))}</h2>
      <p role="status" className="mt-1 text-xs text-slate-500">{t("calendar.count", { count: selected.length })}</p>
      {selected.length ? <ul className="mt-4 space-y-3">{selected.map((item) => <li key={item.appointmentId}>
        <button type="button" onClick={() => onDetails(item)} className="w-full space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-left outline-none hover:border-teal-300 focus-visible:ring-2 focus-visible:ring-primary">
          <span className="block text-xs text-slate-500 tabular-nums">{times.format(appointmentDate(item.startTime))} – {times.format(appointmentDate(item.endTime))}{dateKey(appointmentDate(item.startTime)) !== dateKey(appointmentDate(item.endTime)) && <span className="block">{dates.format(appointmentDate(item.endTime))}</span>}</span>
          <span className="block break-words text-sm font-medium">{patientName(item.patientId, patients)}</span>
          <span className="block break-words text-xs text-slate-500">{doctorName(item, doctorsQuery.data) ?? doctorFallback}</span>
          <AppointmentStatusBadge status={item.status} />
          <span className="sr-only">{t("actions.details")}</span>
        </button>
      </li>)}</ul> : <div className="py-10 text-center"><CalendarDays className="mx-auto size-8 text-slate-400" aria-hidden="true" /><p className="mt-3 text-sm leading-6 text-slate-500">{t("calendar.empty")}</p></div>}
    </section>
  </div>;
}
