import { Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { appointmentStatuses } from "../sdk/appointmentsTypes";
import type { AppointmentFilters } from "../types";

export default function AppointmentsFilters({ filters, onChange, onClear }: { filters: AppointmentFilters; onChange: (filters: AppointmentFilters) => void; onClear: () => void }) {
  const { t } = useTranslation("appointments");
  const fieldClass = "h-10 w-full rounded-lg border border-input bg-white px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20";
  return <div className="flex flex-wrap items-end gap-3">
    <div className="min-w-0 flex-1 basis-60"><label htmlFor="appointment-search" className="mb-2 block text-xs font-medium text-slate-600">{t("filters.search")}</label><div className="relative"><Search className="pointer-events-none absolute top-3 left-3 size-4 text-slate-400" aria-hidden="true" /><input id="appointment-search" type="search" value={filters.search} placeholder={t("filters.placeholder")} onChange={(e) => onChange({ ...filters, search: e.target.value })} className={`${fieldClass} pl-9`} /></div></div>
    <div className="min-w-40 flex-1 sm:flex-none"><label htmlFor="appointment-status" className="mb-2 block text-xs font-medium text-slate-600">{t("fields.status")}</label><select id="appointment-status" value={filters.status} onChange={(e) => onChange({ ...filters, status: e.target.value as AppointmentFilters["status"] })} className={fieldClass}><option value="">{t("filters.allStatuses")}</option>{appointmentStatuses.map((status) => <option key={status} value={status}>{t(`statuses.${status}`)}</option>)}</select></div>
    <div className="min-w-40 flex-1 sm:flex-none"><label htmlFor="appointment-date" className="mb-2 block text-xs font-medium text-slate-600">{t("fields.date")}</label><input id="appointment-date" type="date" value={filters.date} onChange={(e) => onChange({ ...filters, date: e.target.value })} className={fieldClass} /></div>
    {(filters.search || filters.status || filters.date) && <Button variant="ghost" className="h-10" onClick={onClear}><X aria-hidden="true" />{t("filters.clear")}</Button>}
  </div>;
}
