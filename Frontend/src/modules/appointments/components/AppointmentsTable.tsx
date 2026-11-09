import { ArrowLeft, ArrowRight, Eye, Pencil, SearchX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { doctorName, patientName } from "../appointmentUtils";
import type { Appointment } from "../types";
import AppointmentStatusBadge from "./AppointmentStatusBadge";

interface Props {
  appointments: Appointment[];
  total: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  onDetails: (appointment: Appointment) => void;
  onEdit: (appointment: Appointment) => void;
  onClear: () => void;
  filtered: boolean;
}
export default function AppointmentsTable({ appointments, total, page, pageSize, onPage, onDetails, onEdit, onClear, filtered }: Props) {
  const { t, i18n } = useTranslation("appointments");
  const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage, { day: "numeric", month: "short", year: "numeric" });
  const times = new Intl.DateTimeFormat(i18n.resolvedLanguage, { hour: "2-digit", minute: "2-digit", hour12: false });
  if (!total) return <div role="status" className="px-5 py-16 text-center"><SearchX className="mx-auto size-10 text-slate-400" aria-hidden="true" /><h2 className="mt-4 font-semibold">{t("empty.title")}</h2><p className="mt-2 text-sm text-slate-500">{t("empty.description")}</p>{filtered && <Button variant="outline" className="mt-5" onClick={onClear}>{t("filters.clear")}</Button>}</div>;
  return <>
    <div role="region" aria-label={t("table.label")} tabIndex={0} className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
      <table className="w-full min-w-280 text-left text-sm">
        <caption className="sr-only">{t("table.caption")}</caption>
        <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500"><tr>{["patient", "doctor", "date", "startTime", "endTime", "reason", "status", "actions"].map((field) => <th key={field} scope="col" className="px-5 py-3 font-medium">{t(`fields.${field}`)}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">{appointments.map((item) => <tr key={item.id} className="hover:bg-slate-50/70">
          <th scope="row" className="px-5 py-4 text-left font-normal"><button type="button" onClick={() => onDetails(item)} className="text-left font-medium text-slate-800 underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-primary">{patientName(item.patientId)}</button><p className="mt-1 text-xs text-slate-500">{item.id}</p></th>
          <td className="px-5 py-4 whitespace-nowrap text-slate-600">{doctorName(item.doctorId)}</td>
          <td className="px-5 py-4 whitespace-nowrap"><time dateTime={item.startTime}>{dates.format(new Date(item.startTime))}</time></td>
          <td className="px-5 py-4 tabular-nums">{times.format(new Date(item.startTime))}</td>
          <td className="px-5 py-4 whitespace-nowrap tabular-nums">{times.format(new Date(item.endTime))}{item.endTime.slice(0, 10) !== item.startTime.slice(0, 10) && <span className="mt-1 block text-xs text-slate-500">{dates.format(new Date(item.endTime))}</span>}</td>
          <td className="max-w-56 px-5 py-4 break-words text-slate-600">{item.reason}</td>
          <td className="px-5 py-4"><AppointmentStatusBadge status={item.status} /></td>
          <td className="px-5 py-4"><div className="flex items-center gap-1"><Button variant="ghost" size="icon-lg" onClick={() => onDetails(item)} aria-label={t("actions.viewFor", { name: patientName(item.patientId) })} title={t("actions.details")}><Eye aria-hidden="true" /></Button><Button variant="ghost" size="icon-lg" onClick={() => onEdit(item)} aria-label={t("actions.editFor", { name: patientName(item.patientId) })} title={t("actions.edit")}><Pencil aria-hidden="true" /></Button></div></td>
        </tr>)}</tbody>
      </table>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4"><p role="status" className="text-xs text-slate-500">{t("pagination.summary", { start: (page - 1) * pageSize + 1, end: Math.min(page * pageSize, total), total })}</p><nav aria-label={t("pagination.label")} className="flex items-center gap-3"><Button variant="outline" size="icon-lg" disabled={page === 1} onClick={() => onPage(page - 1)} aria-label={t("pagination.previous")}><ArrowLeft aria-hidden="true" /></Button><span className="text-xs text-slate-600">{t("pagination.page", { page, total: Math.ceil(total / pageSize) })}</span><Button variant="outline" size="icon-lg" disabled={page * pageSize >= total} onClick={() => onPage(page + 1)} aria-label={t("pagination.next")}><ArrowRight aria-hidden="true" /></Button></nav></div>
  </>;
}
