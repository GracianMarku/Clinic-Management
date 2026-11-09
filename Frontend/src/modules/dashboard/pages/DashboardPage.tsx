import { useTranslation } from "react-i18next";
import { CalendarDays, Info } from "lucide-react";
import RecentPatients from "../components/RecentPatients";
import StatCard from "../components/StatCard";
import UpcomingAppointments from "../components/UpcomingAppointments";
import { dashboardStats, demoDate } from "../data/dashboardData";

export default function DashboardPage() {
  const { t, i18n } = useTranslation("dashboard");
  const dateLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(demoDate));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{t("title")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          <CalendarDays className="size-4 text-slate-400" aria-hidden="true" />
          <span>{t("demoDay")} <time dateTime={demoDate}>{dateLabel}</time></span>
        </div>
      </div>
      <div className="flex items-start gap-2 rounded-lg border border-teal-100 bg-teal-50/60 px-4 py-3 text-xs leading-5 text-teal-800">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>{t("demoNotice")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {dashboardStats.map((stat) => <StatCard key={stat.icon} stat={stat} />)}
      </div>
      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <UpcomingAppointments />
        <RecentPatients />
      </div>
    </div>
  );
}
