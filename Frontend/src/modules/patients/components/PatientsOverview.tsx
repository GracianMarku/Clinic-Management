import { UserPlus, UsersRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { demoReferenceDate } from "../data/mockPatients";
import type { Patient } from "../types";

export default function PatientsOverview({ patients }: { patients: Patient[] }) {
  const { t, i18n } = useTranslation("patients");
  const month = new Intl.DateTimeFormat(i18n.resolvedLanguage, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(demoReferenceDate));
  const cards = [
    { key: "total", value: patients.length, icon: UsersRound },
    { key: "newThisMonth", value: patients.filter((p) => p.registeredAt.slice(0, 7) === demoReferenceDate.slice(0, 7)).length, icon: UserPlus },
  ];
  return <div className="grid gap-4 sm:grid-cols-2">
    {cards.map(({ key, value, icon: Icon }) => (
      <article key={key} className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-medium text-slate-600">{t(`overview.${key}`)}</h2><span className="flex size-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700"><Icon className="size-5" aria-hidden="true" /></span></div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{new Intl.NumberFormat(i18n.resolvedLanguage).format(value)}</p>
        <p className="mt-2 text-xs text-slate-500">{t(key === "total" ? "overview.demoTotal" : "overview.demoMonth", { month })}</p>
      </article>
    ))}
  </div>;
}
