
import { UsersRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Patient } from "../sdk/patientsTypes";

export default function PatientsOverview({
  patients,
}: {
  patients: Patient[];
}) {
  const { t, i18n } = useTranslation("patients");

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-slate-600">
            {t("overview.total")}
          </h2>

          <span className="flex size-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <UsersRound className="size-5" aria-hidden="true" />
          </span>
        </div>

        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
          {new Intl.NumberFormat(i18n.resolvedLanguage).format(
            patients.length
          )}
        </p>
      </article>
    </div>
  );
}
