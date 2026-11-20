import { Plus, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import PrescriptionFeedback from "../components/PrescriptionFeedback";
import PrescriptionFilters from "../components/PrescriptionFilters";
import PrescriptionsOverview from "../components/PrescriptionsOverview";
import PrescriptionsTable from "../components/PrescriptionsTable";
import { usePrescriptions } from "../hooks/usePrescriptions";
import CreatePrescriptionPopup from "../popups/CreatePrescriptionPopup";
import DeletePrescriptionPopup from "../popups/DeletePrescriptionPopup";
import EditPrescriptionPopup from "../popups/EditPrescriptionPopup";
import { blankFilters, filterPrescriptions, type Filters } from "../prescriptionUtils";
import type { Prescription } from "../sdk/prescriptionsTypes";

type Popup = { kind: "create" } | { kind: "edit" | "delete"; record: Prescription };
const pageSize = 10;

export default function PrescriptionsPage() {
  const { t } = useTranslation("prescriptions");
  const { prescriptions, visits, patients, notice } = usePrescriptions();
  const [filters, setFilters] = useState(blankFilters);
  const [page, setPage] = useState(1);
  const [popup, setPopup] = useState<Popup>();
  const records = useMemo(() => filterPrescriptions(prescriptions.data ?? [], filters, visits.data, patients.data), [prescriptions.data, filters, visits.data, patients.data]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(records.length / pageSize)));
  const invalidRange = filters.from && filters.to && filters.from > filters.to;
  const close = () => setPopup(undefined);
  function changeFilters(next: Filters) { setFilters(next); setPage(1); }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1><p className="mt-1 text-sm text-slate-500">{t("description")}</p></div>
      <div className="flex flex-wrap gap-2">
        <Button size="lg" variant="outline" disabled={prescriptions.loading} onClick={() => { prescriptions.refresh(); visits.refresh(); patients.refresh(); }}><RefreshCw aria-hidden="true" />{t("actions.refresh")}</Button>
        <Button size="lg" onClick={() => setPopup({ kind: "create" })}><Plus aria-hidden="true" />{t("actions.add")}</Button>
      </div>
    </div>
    {notice && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    {prescriptions.data && <PrescriptionsOverview records={prescriptions.data} />}
    {([ [visits, "references.visits"], [patients, "references.patients"] ] as const).map(([resource, label]) =>
      resource.error && <div key={label} className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p>{t(label)}</p><PrescriptionFeedback {...resource} />
      </div>)}
    <section aria-label={t("table.label")} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-5"><PrescriptionFilters filters={filters} onChange={changeFilters} /></div>
      {prescriptions.loading || prescriptions.error ? <div className="p-6"><PrescriptionFeedback {...prescriptions} /></div> :
        invalidRange ? <p role="alert" className="p-6 text-sm text-destructive">{t("filters.invalidRange")}</p> :
          <PrescriptionsTable records={records.slice((currentPage - 1) * pageSize, currentPage * pageSize)} page={currentPage} size={pageSize} total={records.length}
            filtered={Object.values(filters).some(Boolean)} onPage={setPage} onClear={() => changeFilters(blankFilters)}
            onEdit={(record) => setPopup({ kind: "edit", record })} onDelete={(record) => setPopup({ kind: "delete", record })} />}
    </section>
    {popup?.kind === "create" && <CreatePrescriptionPopup onClose={close} />}
    {popup?.kind === "edit" && <EditPrescriptionPopup record={popup.record} onClose={close} />}
    {popup?.kind === "delete" && <DeletePrescriptionPopup id={popup.record.prescriptionId} onClose={close} />}
  </div>;
}
