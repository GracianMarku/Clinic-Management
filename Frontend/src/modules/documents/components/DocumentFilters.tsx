import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { blankFilters, type Filters } from "../documentUtils";
import { documentTypes } from "../sdk/documentsTypes";

const control = "mt-1 block h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function DocumentFilters({ filters, onChange }: { filters: Filters; onChange: (filters: Filters) => void }) {
  const { t } = useTranslation("documents");
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr_1fr_auto] xl:items-end">
    <label className="text-xs font-medium text-slate-600">{t("filters.search")}
      <input type="search" className={control} value={filters.search} placeholder={t("filters.placeholder")} onChange={(event) => onChange({ ...filters, search: event.target.value })} />
    </label>
    <label className="text-xs font-medium text-slate-600">{t("fields.type")}
      <select className={control} value={filters.type} onChange={(event) => onChange({ ...filters, type: event.target.value })}>
        <option value="">{t("filters.allTypes")}</option>
        {documentTypes.map((type) => <option key={type} value={type}>{t("types." + type)}</option>)}
      </select>
    </label>
    {(["from", "to"] as const).map((key) => <label key={key} className="text-xs font-medium text-slate-600">{t("filters." + key)}
      <input type="date" className={control} value={filters[key]} onChange={(event) => onChange({ ...filters, [key]: event.target.value })} />
    </label>)}
    <Button size="lg" variant="outline" disabled={!Object.values(filters).some(Boolean)} onClick={() => onChange(blankFilters)}>{t("actions.clear")}</Button>
  </div>;
}
