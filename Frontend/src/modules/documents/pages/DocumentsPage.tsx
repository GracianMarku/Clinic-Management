import { RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import DocumentFeedback from "../components/DocumentFeedback";
import DocumentFilters from "../components/DocumentFilters";
import DocumentsOverview from "../components/DocumentsOverview";
import DocumentsTable from "../components/DocumentsTable";
import { blankFilters, filterDocuments, type Filters } from "../documentUtils";
import { useDocuments } from "../hooks/useDocuments";
import DeleteDocumentPopup from "../popups/DeleteDocumentPopup";
import EditDocumentPopup from "../popups/EditDocumentPopup";
import type { DocumentMetadata } from "../sdk/documentsTypes";

type Popup = { kind: "edit" | "delete"; record: DocumentMetadata };
const pageSize = 10;

export default function DocumentsPage() {
  const { t } = useTranslation("documents");
  const { documents, visits, patients, notice } = useDocuments();
  const [filters, setFilters] = useState(blankFilters);
  const [page, setPage] = useState(1);
  const [popup, setPopup] = useState<Popup>();
  const records = useMemo(() => filterDocuments(documents.data ?? [], filters, visits.data, patients.data), [documents.data, filters, visits.data, patients.data]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(records.length / pageSize)));
  const invalidRange = filters.from && filters.to && filters.from > filters.to;
  const close = () => setPopup(undefined);
  function changeFilters(next: Filters) { setFilters(next); setPage(1); }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1><p className="mt-1 text-sm text-slate-500">{t("description")}</p></div>
      <Button size="lg" variant="outline" disabled={documents.loading} onClick={() => { documents.refresh(); visits.refresh(); patients.refresh(); }}>
        <RefreshCw aria-hidden="true" />{t("actions.refresh")}
      </Button>
    </div>
    {notice && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    {documents.data && <DocumentsOverview records={documents.data} />}
    {([[visits, "references.visits"], [patients, "references.patients"]] as const).map(([resource, label]) =>
      resource.error && <div key={label} className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p>{t(label)}</p><DocumentFeedback {...resource} />
      </div>)}
    <section aria-label={t("table.label")} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-5"><DocumentFilters filters={filters} onChange={changeFilters} /></div>
      {documents.loading || documents.error ? <div className="p-6"><DocumentFeedback {...documents} /></div> :
        invalidRange ? <p role="alert" className="p-6 text-sm text-destructive">{t("filters.invalidRange")}</p> :
          <DocumentsTable records={records.slice((currentPage - 1) * pageSize, currentPage * pageSize)} page={currentPage} size={pageSize} total={records.length}
            filtered={Object.values(filters).some(Boolean)} onPage={setPage} onClear={() => changeFilters(blankFilters)}
            onEdit={(record) => setPopup({ kind: "edit", record })} onDelete={(record) => setPopup({ kind: "delete", record })} />}
    </section>
    {popup?.kind === "edit" && <EditDocumentPopup record={popup.record} onClose={close} />}
    {popup?.kind === "delete" && <DeleteDocumentPopup record={popup.record} onClose={close} />}
  </div>;
}
