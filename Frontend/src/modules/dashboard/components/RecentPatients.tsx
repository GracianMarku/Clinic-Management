import { useTranslation } from "react-i18next";
import { UsersRound } from "lucide-react";
import { recentPatients } from "../data/dashboardData";

export default function RecentPatients() {
  const { t, i18n } = useTranslation("dashboard");
  const dateFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  return (
    <section aria-labelledby="patients-heading" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <UsersRound className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
        <div>
          <h2 id="patients-heading" className="text-base font-semibold text-slate-900">{t("patients.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("patients.subtitle")}</p>
        </div>
      </div>
      <ul className="divide-y divide-slate-100">
        {recentPatients.map((patient) => (
          <li key={patient.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600" aria-hidden="true">
                {patient.name.split(" ").map((part) => part[0]).join("")}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-800">{patient.name}</p>
                <p className="mt-1 break-all text-xs text-slate-500">{patient.email}</p>
              </div>
            </div>
            <div className="pl-13 text-xs sm:pl-0">
              <p className="text-slate-500">{t("patients.registered")}</p>
              <time dateTime={patient.registered} className="mt-1 block text-slate-700">{dateFormatter.format(new Date(patient.registered))}</time>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
