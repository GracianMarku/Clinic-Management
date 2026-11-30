import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { visitStatuses, type VisitStatus } from "../sdk/visitsTypes";
import { blankFilters, type VisitFilters as Filters } from "../visitUtils";

const controlClass = "h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function VisitFilters({ filters, onChange }: { filters: Filters; onChange: (filters: Filters) => void }) {
  const { t } = useTranslation("visits");
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(14rem,2fr)_1fr_1fr_1fr_auto] lg:items-end">
    <label className="space-y-1.5 text-xs font-medium text-slate-600">
      <span>{t("filters.search")}</span>
      <span className="relative block"><Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" aria-hidden="true" />
        <input className={`${controlClass} pl-9`} type="search" value={filters.search} onChange={(event) => onChange({ ...filters, search: event.target.value })} placeholder={t("filters.placeholder")} />
      </span>
    </label>
    <label className="space-y-1.5 text-xs font-medium text-slate-600"><span>{t("fields.status")}</span>
      <select className={controlClass} value={filters.status} onChange={(event) => onChange({ ...filters, status: event.target.value as VisitStatus | "" })}>
        <option value="">{t("filters.allStatuses")}</option>
        {visitStatuses.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
      </select>
    </label>
    <label className="space-y-1.5 text-xs font-medium text-slate-600"><span>{t("filters.from")}</span>
      <input className={controlClass} type="date" value={filters.from} onChange={(event) => onChange({ ...filters, from: event.target.value })} />
    </label>
    <label className="space-y-1.5 text-xs font-medium text-slate-600"><span>{t("filters.to")}</span>
      <input className={controlClass} type="date" value={filters.to} onChange={(event) => onChange({ ...filters, to: event.target.value })} />
    </label>
    <Button size="lg" variant="outline" disabled={!Object.values(filters).some(Boolean)} onClick={() => onChange(blankFilters)}>{t("actions.clear")}</Button>
  </div>;
}
