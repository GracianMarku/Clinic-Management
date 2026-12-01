import { useCanManageClinicalRecord } from "@/modules/auth/hooks/usePermissions";
import { ArrowLeft, ArrowRight, ClipboardCheck, Eye, Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useVisits } from "../hooks/useVisits";
import type { Visit } from "../sdk/visitsTypes";
import { canDeleteVisit, formatVisitDate } from "../visitUtils";

interface Props {
  rows: Visit[];
  names: ReadonlyMap<number, string>;
  total: number;
  page: number;
  pageSize: number;
  filtered: boolean;
  onPage: (page: number) => void;
  onClear: () => void;
  onEdit: (visit: Visit) => void;
  onDelete: (visit: Visit) => void;
}

export default function VisitsTable({ rows, names, total, page, pageSize, filtered, onPage, onClear, onEdit, onDelete }: Props) {
  const canManage = useCanManageClinicalRecord();
  const { t, i18n } = useTranslation("visits");
  const { doctorsQuery } = useVisits();
  const doctorFallback = t(doctorsQuery.isPending ? "references.doctorsLoading" : "references.doctorUnavailable");
  if (!rows.length) return <div className="grid justify-items-center gap-3 p-10 text-center">
    <ClipboardCheck aria-hidden="true" className="size-8 text-slate-400" />
    <p className="font-semibold">{t(filtered ? "table.noMatches" : "table.empty")}</p>
    {!filtered && <p className="text-sm text-slate-500">{t("table.emptyHint")}</p>}
    {filtered && <Button variant="outline" onClick={onClear}>{t("actions.clear")}</Button>}
  </div>;

  const pages = Math.ceil(total / pageSize);
  return <>
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("table.label")}>
      <table className="w-full min-w-[48rem] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
          {(["visitId", "patientId", "doctorId", "visitDate", "status", "actions"] as const).map((field) => <th key={field} scope="col" className="px-5 py-3 font-medium">{t(`fields.${field}`)}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((visit) => <tr key={visit.visitId} className="hover:bg-slate-50/70">
            <th scope="row" className="px-5 py-4 font-medium"><Link to={`/visits/${visit.visitId}`} className="text-primary underline-offset-4 hover:underline">#{visit.visitId}</Link></th>
            <td className="px-5 py-4">{names.get(visit.patientId) ?? t("patientId", { id: visit.patientId })}</td>
            <td className="max-w-48 px-5 py-4 wrap-anywhere text-slate-600">{doctorsQuery.data?.find((doctor) => doctor.id === visit.doctorId)?.fullName ?? doctorFallback}</td>
            <td className="px-5 py-4 whitespace-nowrap"><time dateTime={visit.visitDate}>{formatVisitDate(visit.visitDate, i18n.language, t("notProvided"))}</time></td>
            <td className="px-5 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${visit.status === "Completed" ? "bg-teal-50 text-teal-800" : "bg-slate-100 text-slate-700"}`}>{t(`status.${visit.status}`)}</span></td>
            <td className="px-5 py-4"><div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-lg" nativeButton={false} render={<Link to={`/visits/${visit.visitId}`} />} aria-label={t("actions.viewFor", { id: visit.visitId })} title={t("actions.view")}><Eye aria-hidden="true" /></Button>
              {canManage("visits.update", visit.doctorId) && <Button variant="ghost" size="icon-lg" onClick={() => onEdit(visit)} aria-label={t("actions.editFor", { id: visit.visitId })} title={t("actions.edit")}><Pencil aria-hidden="true" /></Button>}
              {canDeleteVisit(visit) && canManage("visits.delete", visit.doctorId) && <Button variant="ghost" size="icon-lg" onClick={() => onDelete(visit)} aria-label={t("actions.deleteFor", { id: visit.visitId })} title={t("actions.delete")}><Trash2 aria-hidden="true" /></Button>}
            </div></td>
          </tr>)}
        </tbody>
      </table>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
      <p className="text-xs text-slate-500" role="status">{t("pagination.summary", { start: (page - 1) * pageSize + 1, end: Math.min(page * pageSize, total), total })}</p>
      <nav aria-label={t("pagination.label")} className="flex items-center gap-3">
        <Button variant="outline" size="icon-lg" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label={t("pagination.previous")}><ArrowLeft aria-hidden="true" /></Button>
        <span className="text-xs text-slate-600">{t("pagination.page", { page, total: pages })}</span>
        <Button variant="outline" size="icon-lg" disabled={page === pages} onClick={() => onPage(page + 1)} aria-label={t("pagination.next")}><ArrowRight aria-hidden="true" /></Button>
      </nav>
    </div>
  </>;
}
