import { useTranslation } from "react-i18next";
import { CalendarClock, CalendarDays, ClipboardCheck, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const icons = {
  patients: UsersRound,
  appointments: CalendarDays,
  visits: ClipboardCheck,
  upcoming: CalendarClock,
};

export default function StatCard({ icon, value, status, href, retry }: {
  icon: keyof typeof icons; value?: number; status: "loading" | "error" | "ready"; href: string; retry: () => void;
}) {
  const { t, i18n } = useTranslation("dashboard");
  const Icon = icons[icon];
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="pt-1 text-sm font-medium text-slate-600"><Link to={href} className="hover:underline">{t(`stats.${icon}.label`)}</Link></h2>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      {value !== undefined
        ? <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 tabular-nums">{new Intl.NumberFormat(i18n.resolvedLanguage).format(value)}</p>
        : <p role={status === "error" ? "alert" : "status"} className="mt-3 text-sm text-slate-500">{t(status === "loading" ? "state.loading" : "state.error")}</p>}
      <p className="mt-2 text-xs leading-5 text-slate-500">{t(`stats.${icon}.detail`)}</p>
      {status === "error" && <Button variant="outline" size="sm" className="mt-2" onClick={retry}>{t("state.retry")}</Button>}
    </article>
  );
}
