import { Plus, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import VisitFilters from "../components/VisitFilters";
import VisitsOverview from "../components/VisitsOverview";
import VisitsTable from "../components/VisitsTable";
import { useVisits } from "../hooks/useVisits";
import CreateVisitPopup from "../popups/CreateVisitPopup";
import DeleteVisitPopup from "../popups/DeleteVisitPopup";
import EditVisitPopup from "../popups/EditVisitPopup";
import type { Visit } from "../sdk/visitsTypes";
import { blankFilters, filterVisits, isVisitId, type VisitFilters as Filters } from "../visitUtils";

type Popup = { kind: "create" } | { kind: "edit" | "delete"; visit: Visit };
const pageSize = 10;
const emptyNames: ReadonlyMap<number, string> = new Map();

export default function VisitsPage() {
  const { t } = useTranslation("visits");
  const can = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawAppointmentId = searchParams.get("appointmentId");
  const appointmentId = rawAppointmentId && /^\d+$/.test(rawAppointmentId) ? Number(rawAppointmentId) : 0;
  const startingAppointment = can("visits.create") && isVisitId(appointmentId);
  const { visits, patients, notice } = useVisits();
  const [filters, setFilters] = useState(blankFilters);
  const [page, setPage] = useState(1);
  const [popup, setPopup] = useState<Popup>();
  const names = patients.data ?? emptyNames;
  const filtered = useMemo(() => filterVisits(visits.data ?? [], filters, names), [visits.data, filters, names]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const rangeInvalid = filters.from && filters.to && filters.from > filters.to;

  function changeFilters(next: Filters) {
    setFilters(next);
    setPage(1);
  }

  function closePopup() {
    setPopup(undefined);
    if (startingAppointment) {
      const next = new URLSearchParams(searchParams);
      next.delete("appointmentId");
      setSearchParams(next, { replace: true });
    }
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1><p className="mt-1 text-sm text-slate-500">{t("description")}</p></div>
      <div className="flex flex-wrap gap-2">
        <Button size="lg" variant="outline" disabled={visits.isLoading} onClick={visits.refresh}><RefreshCw aria-hidden="true" />{t("actions.refresh")}</Button>
        {can("visits.create") && <Button size="lg" onClick={() => setPopup({ kind: "create" })}><Plus aria-hidden="true" />{t("actions.add")}</Button>}
      </div>
    </div>
    {notice && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    {visits.data && !visits.error && <VisitsOverview visits={visits.data} />}
    {patients.isLoading && <p role="status" className="text-sm text-slate-500">{t("form.loadingPatients")}</p>}
    {patients.error && <div role="alert" className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><p>{t("form.patientError")} {t(patients.error)}</p><Button variant="outline" onClick={patients.refresh}>{t("actions.retry")}</Button></div>}
    <section aria-label={t("table.label")} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-5"><VisitFilters filters={filters} onChange={changeFilters} /></div>
      {visits.isLoading ? <p role="status" className="p-6 text-sm text-slate-500">{t("loading")}</p> : visits.error ?
        <div role="alert" className="space-y-3 p-6"><p className="text-sm text-destructive">{t(visits.error)}</p><Button variant="outline" onClick={visits.refresh}>{t("actions.retry")}</Button></div> : rangeInvalid ?
        <p role="alert" className="p-6 text-sm text-destructive">{t("validation.dateRange")}</p> :
        <VisitsTable rows={filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)} names={names} total={filtered.length} page={currentPage} pageSize={pageSize} filtered={Object.values(filters).some(Boolean)} onPage={setPage} onClear={() => changeFilters(blankFilters)} onEdit={(visit) => setPopup({ kind: "edit", visit })} onDelete={(visit) => setPopup({ kind: "delete", visit })} />}
    </section>
    {can("visits.create") && (startingAppointment || popup?.kind === "create") &&
      <CreateVisitPopup key={appointmentId} appointmentId={startingAppointment ? appointmentId : undefined} onClose={closePopup} />}
    {popup?.kind === "edit" && <EditVisitPopup visit={popup.visit} onClose={closePopup} />}
    {popup?.kind === "delete" && <DeleteVisitPopup id={popup.visit.visitId} onClose={closePopup} />}
  </div>;
}
