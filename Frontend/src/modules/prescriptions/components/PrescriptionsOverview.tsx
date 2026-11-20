import { CalendarDays, CalendarRange, Pill } from "lucide-react";
import { useTranslation } from "react-i18next";
import { utcDay } from "../prescriptionUtils";
import type { Prescription } from "../sdk/prescriptionsTypes";

export default function PrescriptionsOverview({ records }: { records: Prescription[] }) {
  const { t, i18n } = useTranslation("prescriptions");
  const today = utcDay();
  const cards = [
    { label: "total", count: records.length, Icon: Pill },
    { label: "today", count: records.filter((record) => record.date.slice(0, 10) === today).length, Icon: CalendarDays },
    { label: "month", count: records.filter((record) => record.date.slice(0, 7) === today.slice(0, 7)).length, Icon: CalendarRange },
  ];
  const formatter = new Intl.NumberFormat(i18n.language);
  return <section aria-label={t("overview.label")} className="grid gap-4 sm:grid-cols-3">
    {cards.map(({ label, count, Icon }) => <div key={label} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><Icon className="size-5" aria-hidden="true" /></span>
      <div><p className="text-sm font-medium text-slate-600">{t("overview." + label)}</p><p className="text-2xl font-semibold tracking-tight">{formatter.format(count)}</p></div>
    </div>)}
  </section>;
}
