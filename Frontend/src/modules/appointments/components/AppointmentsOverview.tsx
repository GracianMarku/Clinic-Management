import { CalendarCheck, CalendarClock, CalendarDays, CalendarX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { appointmentStats } from "../appointmentUtils";
import type { Appointment } from "../sdk/appointmentsTypes";

export default function AppointmentsOverview({ appointments, now }: { appointments: Appointment[]; now: Date }) {
  const { t, i18n } = useTranslation("appointments");
  const stats = appointmentStats(appointments, now);
  const cards = [{ key: "total", icon: CalendarDays }, { key: "today", icon: CalendarCheck }, { key: "upcoming", icon: CalendarClock }, { key: "cancelled", icon: CalendarX }] as const;
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
    {cards.map(({ key, icon: Icon }) => <article key={key} className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3"><h2 className="pt-1 text-sm font-medium text-slate-600">{t(`stats.${key}`)}</h2><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700"><Icon className="size-5" aria-hidden="true" /></span></div>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{new Intl.NumberFormat(i18n.resolvedLanguage).format(stats[key])}</p>
      <p className="mt-2 text-xs leading-5 text-slate-500">{t(`stats.${key}Hint`)}</p>
    </article>)}
  </div>;
}
