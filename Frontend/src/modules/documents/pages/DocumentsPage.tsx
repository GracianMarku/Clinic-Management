import { RefreshCw, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import DocumentFeedback from "../components/DocumentFeedback";
import DocumentFilters from "../components/DocumentFilters";
import DocumentForm from "../components/DocumentForm";
import DocumentsCards, { type DocumentAction } from "../components/DocumentsCards";
import DocumentsOverview from "../components/DocumentsOverview";
import { blankFilters, filterDocuments, type Filters } from "../documentUtils";
import { useDocumentList, useDocuments } from "../hooks/useDocuments";
import DocumentAnalysisPopup from "../popups/DocumentAnalysisPopup";
import DeleteDocumentPopup from "../popups/DeleteDocumentPopup";
import EditDocumentPopup from "../popups/EditDocumentPopup";
import PreviewDocumentPopup from "../popups/PreviewDocumentPopup";
import type { DocumentMetadata } from "../sdk/documentsTypes";

type Popup = { kind: "upload" } | { kind: DocumentAction; record: DocumentMetadata };
const pageSize = 12;

export default function DocumentsPage() {
  const { t } = useTranslation("documents");
  const { notice } = useDocuments();
  const documents = useDocumentList();
  const [filters, setFilters] = useState(blankFilters);
  const [page, setPage] = useState(1);
  const [popup, setPopup] = useState<Popup>();
  const records = useMemo(() => filterDocuments(documents.data ?? [], filters), [documents.data, filters]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(records.length / pageSize)));
  const invalidRange = filters.from && filters.to && filters.from > filters.to;
  const close = () => setPopup(undefined);
  function changeFilters(next: Filters) { setFilters(next); setPage(1); }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1><p className="mt-1 text-sm text-slate-500">{t("description")}</p></div>
      <div className="flex flex-wrap gap-2">
        <Button size="lg" variant="outline" disabled={documents.isFetching} onClick={() => void documents.refetch()}>
          <RefreshCw aria-hidden="true" />{t("actions.refresh")}
        </Button>
        <Button size="lg" onClick={() => setPopup({ kind: "upload" })}><Upload aria-hidden="true" />{t("actions.upload")}</Button>
      </div>
    </div>
    {notice && <p role="status" className="text-sm font-medium text-teal-800">{t(notice)}</p>}
    {documents.data && <DocumentsOverview records={documents.data} />}
    <section aria-label={t("list.label")} className="min-w-0 rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-5"><DocumentFilters filters={filters} onChange={changeFilters} /></div>
      {documents.isPending || documents.isError ? <div className="p-6"><DocumentFeedback query={documents} /></div> :
        invalidRange ? <p role="alert" className="p-6 text-sm text-destructive">{t("filters.invalidRange")}</p> :
          <DocumentsCards records={records.slice((currentPage - 1) * pageSize, currentPage * pageSize)} page={currentPage} size={pageSize} total={records.length}
            filtered={Object.values(filters).some(Boolean)} onPage={setPage} onClear={() => changeFilters(blankFilters)}
            onAction={(kind, record) => setPopup({ kind, record })} />}
    </section>
    {popup?.kind === "upload" && <DocumentForm onClose={close} />}
    {popup?.kind === "preview" && <PreviewDocumentPopup record={popup.record} onClose={close} />}
    {popup?.kind === "analyze" && <DocumentAnalysisPopup record={popup.record} onClose={close} />}
    {popup?.kind === "edit" && <EditDocumentPopup id={popup.record.documentId} onClose={close} />}
    {popup?.kind === "delete" && <DeleteDocumentPopup record={popup.record} onClose={close} />}
  </div>;
}
