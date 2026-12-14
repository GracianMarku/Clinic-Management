import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { ArrowLeft, ArrowRight, Eye, File, FileImage, FileText, Pencil, ScanLine, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { canAnalyzeDocument, documentFileKind, documentTypeName, formatFileSize, formatUploadDate } from "../documentUtils";
import type { DocumentMetadata } from "../sdk/documentsTypes";
import DocumentDownloadButton from "./DocumentDownloadButton";

export type DocumentAction = "preview" | "analyze" | "edit" | "delete";

interface Props {
  records: DocumentMetadata[];
  page: number;
  size: number;
  total: number;
  filtered: boolean;
  onPage: (page: number) => void;
  onClear: () => void;
  onAction: (action: DocumentAction, record: DocumentMetadata) => void;
}

export default function DocumentsCards({ records, page, size, total, filtered, onPage, onClear, onAction }: Props) {
  const can = usePermissions();
  const { t, i18n } = useTranslation("documents");
  if (!records.length) return <div className="grid justify-items-center gap-3 p-10 text-center">
    <FileText aria-hidden="true" className="size-8 text-slate-400" />
    <p role="status" className="font-semibold">{t(filtered ? "list.noMatches" : "list.empty")}</p>
    {filtered && <Button variant="outline" onClick={onClear}>{t("actions.clear")}</Button>}
  </div>;

  const pages = Math.ceil(total / size);
  const unavailable = t("unavailable");
  return <>
    <ul className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5 2xl:grid-cols-3">
      {records.map((record) => {
        const name = record.fileName?.trim() || t("unnamedFile");
        const category = documentTypeName(record.type);
        const kind = documentFileKind(record.contentType, record.fileName);
        const Icon = kind === "pdf" ? FileText : kind === "image" ? FileImage : File;
        return <li key={record.documentId} className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-teal-50 text-teal-700"><Icon className="size-5" aria-hidden="true" /></span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold wrap-anywhere"><Link to={`/documents/${record.documentId}`} className="text-primary underline-offset-4 hover:underline">{name}</Link></h2>
              <p className="mt-1 text-sm wrap-anywhere text-slate-600">{record.patientFullName?.trim() || t("patientNameUnavailable")}</p>
            </div>
          </div>
          <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            <div><dt className="text-slate-500">{t("fields.type")}</dt><dd className="mt-1 font-medium">{category ? t("types." + category) : unavailable}</dd></div>
            <div><dt className="text-slate-500">{t("fields.uploadedAt")}</dt><dd className="mt-1 font-medium">{formatUploadDate(record.uploadedAt, i18n.language, unavailable)}</dd></div>
            <div><dt className="text-slate-500">{t("fields.size")}</dt><dd className="mt-1 font-medium">{formatFileSize(record.sizeBytes, i18n.language, unavailable)}</dd></div>
          </dl>
          {record.description?.trim() && <p className="mt-3 text-sm wrap-anywhere whitespace-pre-wrap text-slate-700">{record.description}</p>}
          <div className="mt-auto pt-4">
            <div className="flex flex-wrap items-start gap-2 border-t border-slate-100 pt-3">
              {can("documents.preview") && <Button type="button" variant="outline" onClick={() => onAction("preview", record)}><Eye aria-hidden="true" />{t("actions.preview")}</Button>}
              {can("documents.analyze") && canAnalyzeDocument(record) &&
                <Button type="button" variant="outline" onClick={() => onAction("analyze", record)}><ScanLine aria-hidden="true" />{t("analysis.action")}</Button>}
              {can("documents.download") && <DocumentDownloadButton record={record} />}
              {can("documents.update") && <Button type="button" variant="ghost" onClick={() => onAction("edit", record)}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>}
              {can("documents.delete") && <Button type="button" variant="destructive" onClick={() => onAction("delete", record)}><Trash2 aria-hidden="true" />{t("actions.delete")}</Button>}
            </div>
          </div>
        </li>;
      })}
    </ul>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
      <p role="status" className="text-xs text-slate-500">{t("pagination.summary", { start: (page - 1) * size + 1, end: Math.min(page * size, total), total })}</p>
      {pages > 1 && <nav aria-label={t("pagination.label")} className="flex items-center gap-3">
        <Button variant="outline" size="icon-lg" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label={t("pagination.previous")}><ArrowLeft aria-hidden="true" /></Button>
        <span className="text-xs text-slate-600">{t("pagination.page", { page, pages })}</span>
        <Button variant="outline" size="icon-lg" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t("pagination.next")}><ArrowRight aria-hidden="true" /></Button>
      </nav>}
    </div>
  </>;
}
