import { CalendarDays, ClipboardCheck, FileText, Pill } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function PatientHistory() {
  const { t } = useTranslation("patients");
  const sections = [
    { key: "appointments", icon: CalendarDays }, { key: "visits", icon: ClipboardCheck },
    { key: "prescriptions", icon: Pill }, { key: "documents", icon: FileText },
  ];
  return <section aria-labelledby="history-heading" className="space-y-4">
    <h2 id="history-heading" className="text-lg font-semibold">{t("history.title")}</h2>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {sections.map(({ key, icon: Icon }) => <article key={key} className="rounded-xl border border-slate-200 bg-white p-5">
        <Icon className="size-5 text-teal-700" aria-hidden="true" />
        <h3 className="mt-3 text-sm font-semibold">{t(`history.${key}`)}</h3>
        <p className="mt-2 text-xs leading-5 text-slate-500">{t("history.placeholder")}</p>
      </article>)}
    </div>
  </section>;
}
