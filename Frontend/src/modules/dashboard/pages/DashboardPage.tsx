import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useTranslation } from "react-i18next";
import { CalendarDays, Info } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { apiSessionExpiry } from "@/lib/apiClient";
import { dateKey } from "../../appointments/appointmentUtils";
import RecentPatients from "../components/RecentPatients";
import StatCard from "../components/StatCard";
import UpcomingAppointments from "../components/UpcomingAppointments";
import { useDashboard } from "../hooks/useDashboard";

function DashboardContent() {
  const can = usePermissions();
  const { t, i18n } = useTranslation("dashboard");
  const { patients, patientNames, recentPatients, appointments, visits, now, schedule, completed } = useDashboard();
  const patientStatus = patients.data ? "ready" : patients.isError ? "error" : "loading";
  const retryPatients = () => { void patients.refetch(); };
  const dateLabel = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "numeric", month: "long", year: "numeric",
  }).format(now);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">{t("title")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          <CalendarDays className="size-4 text-slate-400" aria-hidden="true" />
          <span>{t("today")} <time dateTime={dateKey(now)}>{dateLabel}</time></span>
        </div>
      </div>
      <div className="flex items-start gap-2 rounded-lg border border-teal-100 bg-teal-50/60 px-4 py-3 text-xs leading-5 text-teal-800">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>{t("timeNotice")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="patients" value={patients.data?.length} status={patientStatus} href="/patients" retry={retryPatients} />
        <StatCard icon="appointments" value={schedule?.today} status={appointments.status} href="/appointments" retry={appointments.refresh} />
        {can("visits.read") && <StatCard icon="visits" value={completed} status={visits.status} href="/visits" retry={visits.refresh} />}
        <StatCard icon="upcoming" value={schedule?.upcoming.length} status={appointments.status} href="/appointments" retry={appointments.refresh} />
      </div>
      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <UpcomingAppointments entries={schedule?.upcoming ?? []} status={appointments.status} patientNames={patientNames} retry={appointments.refresh} />
        <RecentPatients entries={recentPatients} status={patientStatus} retry={retryPatients} />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const expiry = apiSessionExpiry();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expiry) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);
  return expiry && !expired ? <DashboardContent /> : <Navigate to="/login" replace />;
}
