import { useTranslation } from "react-i18next";
import { AppointmentStatus } from "../sdk/appointmentsTypes";

const styles: Record<AppointmentStatus, string> = {
  [AppointmentStatus.Scheduled]: "border-teal-100 bg-teal-50 text-teal-800",
  [AppointmentStatus.CheckedIn]: "border-blue-100 bg-blue-50 text-blue-800",
  [AppointmentStatus.Completed]: "border-slate-200 bg-slate-100 text-slate-700",
  [AppointmentStatus.Cancelled]: "border-red-100 bg-red-50 text-red-800",
  [AppointmentStatus.NoShow]: "border-amber-100 bg-amber-50 text-amber-800",
};
export default function AppointmentStatusBadge({ status }: { status: AppointmentStatus }) {
  const { t } = useTranslation("appointments");
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${styles[status]}`}><span className="size-1.5 rounded-full bg-current" aria-hidden="true" />{t(`statuses.${status}`)}</span>;
}
