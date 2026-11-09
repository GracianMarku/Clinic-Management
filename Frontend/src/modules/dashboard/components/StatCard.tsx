import { useTranslation } from "react-i18next";
import { CalendarClock, CalendarDays, ClipboardCheck, UsersRound } from "lucide-react";
import type { dashboardStats } from "../data/dashboardData";

const icons = {
  patients: UsersRound,
  appointments: CalendarDays,
  visits: ClipboardCheck,
  upcoming: CalendarClock,
};

export default function StatCard({ stat }: { stat: (typeof dashboardStats)[number] }) {
  const { t, i18n } = useTranslation("dashboard");
  const Icon = icons[stat.icon];
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-1 text-sm font-medium text-slate-600">{t(`stats.${stat.icon}.label`)}</h2>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">{new Intl.NumberFormat(i18n.resolvedLanguage).format(stat.value)}</p>
      <p className="mt-2 text-xs leading-5 text-slate-500">{t(`stats.${stat.icon}.detail`)}</p>
    </article>
  );
}
