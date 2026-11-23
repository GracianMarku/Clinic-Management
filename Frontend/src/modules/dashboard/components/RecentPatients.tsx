import { useTranslation } from "react-i18next";
import { UsersRound } from "lucide-react";
import { Link } from "react-router-dom";

export default function RecentPatients() {
  const { t } = useTranslation("dashboard");
  return (
    <section aria-labelledby="patients-heading" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
        <UsersRound className="mt-0.5 size-5 shrink-0 text-teal-700" aria-hidden="true" />
        <div>
          <h2 id="patients-heading" className="text-base font-semibold text-slate-900">{t("patients.title")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("patients.subtitle")}</p>
        </div>
      </div>
      <div className="space-y-2 px-5 py-4 text-sm text-slate-600 sm:px-6">
        <p>{t("patients.unavailable")}</p>
        <Link to="/patients" className="font-medium text-primary hover:underline">{t("patients.open")}</Link>
      </div>
    </section>
  );
}
