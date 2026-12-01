import { useCanManageClinicalRecord } from "@/modules/auth/hooks/usePermissions";
import { ArrowLeft, ArrowRight, Eye, Pencil, Pill, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { usePrescriptions } from "../hooks/usePrescriptions";
import { formatPrescriptionDay } from "../prescriptionUtils";
import type { Prescription } from "../sdk/prescriptionsTypes";

interface Props {
  records: Prescription[]; page: number; size: number; total: number; filtered: boolean;
  onPage: (page: number) => void; onClear: () => void; onEdit: (record: Prescription) => void; onDelete: (record: Prescription) => void;
}

export default function PrescriptionsTable({ records, page, size, total, filtered, onPage, onClear, onEdit, onDelete }: Props) {
  const canManage = useCanManageClinicalRecord();
  const { t, i18n } = useTranslation("prescriptions");
  const { patients, visits } = usePrescriptions();
  if (!records.length) return <div className="grid justify-items-center gap-3 p-10 text-center">
    <Pill aria-hidden="true" className="size-8 text-slate-400" />
    <p className="font-semibold">{t(filtered ? "table.noMatches" : "table.empty")}</p>
    {filtered && <Button variant="outline" onClick={onClear}>{t("actions.clear")}</Button>}
  </div>;
  const pages = Math.ceil(total / size);
  return <>
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("table.label")}>
      <table className="w-full min-w-[40rem] text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
          {["id", "patient", "visit", "date", "actions"].map((field) => <th key={field} scope="col" className="px-5 py-3 font-medium">{t("fields." + field)}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-slate-100">
          {records.map((record) => {
            const { prescriptionId: id, visitId, date } = record;
            const patientId = visits.data?.get(visitId)?.patientId;
            const path = "/prescriptions/" + id;
            return <tr key={id} className="hover:bg-slate-50/70">
              <th scope="row" className="px-5 py-4 font-medium"><Link to={path} className="text-primary hover:underline">#{id}</Link></th>
              <td className="px-5 py-4">{patientId === undefined ? t("unavailable") : patients.data?.get(patientId) ?? t("patientId", { id: patientId })}</td>
              <td className="px-5 py-4"><Link to={"/visits/" + visitId} className="text-primary hover:underline">{t("visitId", { id: visitId })}</Link></td>
              <td className="px-5 py-4 whitespace-nowrap"><time dateTime={date}>{formatPrescriptionDay(date, i18n.language, t("unavailable"))}</time><p className="mt-1 text-xs text-slate-500">{t(record.releasedAt ? "release.released" : "release.unreleased")}</p></td>
              <td className="px-5 py-4"><div className="flex items-center gap-1">
                <Button variant="ghost" size="icon-lg" nativeButton={false} render={<Link to={path} />} aria-label={t("actions.viewFor", { id })}><Eye aria-hidden="true" /></Button>
                {canManage("prescriptions.update", visits.data?.get(visitId)?.doctorId) && <Button variant="ghost" size="icon-lg" onClick={() => onEdit(record)} aria-label={t("actions.editFor", { id })}><Pencil aria-hidden="true" /></Button>}
                {canManage("prescriptions.delete", visits.data?.get(visitId)?.doctorId) && <Button variant="ghost" size="icon-lg" onClick={() => onDelete(record)} aria-label={t("actions.deleteFor", { id })}><Trash2 aria-hidden="true" /></Button>}
              </div></td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4">
      <p role="status" className="text-xs text-slate-500">{t("pagination.summary", { start: (page - 1) * size + 1, end: Math.min(page * size, total), total })}</p>
      <nav aria-label={t("pagination.label")} className="flex items-center gap-3">
        <Button variant="outline" size="icon-lg" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label={t("pagination.previous")}><ArrowLeft aria-hidden="true" /></Button>
        <span className="text-xs text-slate-600">{t("pagination.page", { page, pages })}</span>
        <Button variant="outline" size="icon-lg" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t("pagination.next")}><ArrowRight aria-hidden="true" /></Button>
      </nav>
    </div>
  </>;
}
