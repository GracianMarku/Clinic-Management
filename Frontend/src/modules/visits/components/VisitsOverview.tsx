import { CalendarDays, CalendarRange, ClipboardCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Visit } from "../sdk/visitsTypes";
import { visitStats } from "../visitUtils";

export default function VisitsOverview({ visits }: { visits: Visit[] }) {
  const { t, i18n } = useTranslation("visits");
  const stats = visitStats(visits, new Date());
  const format = new Intl.NumberFormat(i18n.language);
  const cards = [ { key: "total", icon: ClipboardCheck }, { key: "today", icon: CalendarDays }, { key: "month", icon: CalendarRange } ] as const;

  return <section aria-label={t("overview.label")} className="grid gap-4 sm:grid-cols-3">
    {cards.map(({ key, icon: Icon }) => <div key={key} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><Icon className="size-5" aria-hidden="true" /></span>
      <div><p className="text-sm font-medium text-slate-600">{t(`overview.${key}`)}</p><p className="text-2xl font-semibold tracking-tight">{format.format(stats[key])}</p></div>
    </div>)}
  </section>;
}
