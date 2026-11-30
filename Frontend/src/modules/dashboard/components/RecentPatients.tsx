import { useTranslation } from "react-i18next";
import { UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import type { Patient } from "../../patients/sdk/patientsTypes";

export default function RecentPatients({ entries, status, retry }: {
  entries: { patient: Patient; registeredAt: Date }[];
  status: "loading" | "error" | "ready";
  retry: () => void;
}) {
  const { t, i18n } = useTranslation("dashboard");
  const dateFormatter = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "medium" });
  return (
    <section aria-labelledby="patients-heading" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <UsersRound className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
        <div>
          <h2 id="patients-heading" className="text-base font-semibold text-slate-900">{t("patients.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("patients.subtitle")}</p>
        </div>
      </div>
      {status === "loading" ? <p role="status" className="px-5 py-4 text-sm text-slate-500 sm:px-6">{t("state.loading")}</p>
        : status === "error" ? <div className="space-y-2 px-5 py-4 text-sm text-slate-600 sm:px-6">
          <p role="alert">{t("state.error")}</p>
          <Button variant="outline" size="sm" onClick={retry}>{t("state.retry")}</Button>
        </div>
        : entries.length === 0 ? <p className="px-5 py-4 text-sm text-slate-500 sm:px-6">{t("patients.empty")}</p>
        : <ul className="divide-y divide-slate-100">
          {entries.map(({ patient: { patientId, firstName, lastName }, registeredAt }) => (
            <li key={patientId}>
              <Link to={`/patients/${patientId}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 sm:px-6">
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-semibold text-teal-700">
                  {(firstName.trim().charAt(0) + lastName.trim().charAt(0)).toLocaleUpperCase(i18n.resolvedLanguage)}
                </span>
                <span className="min-w-0 wrap-anywhere">
                  <span className="block text-sm font-medium text-slate-800">{firstName} {lastName}</span>
                  <time dateTime={registeredAt.toISOString()} className="mt-1 block text-xs text-slate-500">{dateFormatter.format(registeredAt)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>}
      <div className="border-t border-slate-100 px-5 py-3 sm:px-6">
        <Link to="/patients" className="text-xs font-medium text-primary hover:underline">{t("patients.open")}</Link>
      </div>
    </section>
  );
}
