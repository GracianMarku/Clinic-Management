import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { formatClinicTime } from "../appointmentRequestSchedule";
import { useAppointmentRequests, useRefreshAppointmentRequests } from "../hooks/useAppointmentRequests";
import { useAppointments } from "../hooks/useAppointments";
import ReviewAppointmentRequestPopup from "../popups/ReviewAppointmentRequestPopup";
import { appointmentRequestErrorKey, requestStatuses, type RequestStatus } from "../sdk/appointmentRequestsApi";
import AppointmentsPagination from "./AppointmentsPagination";

const pageSize = 20;
const columns = ["visitor", "phone", "originalTime", "created", "status", "actions"] as const;
const statusStyles = {
  Pending: "border-amber-200 bg-amber-50 text-amber-900",
  Confirmed: "border-teal-100 bg-teal-50 text-teal-800",
  Rejected: "border-slate-200 bg-slate-100 text-slate-700",
};

export default function AppointmentRequestsPanel() {
  const { t, i18n } = useTranslation("appointments");
  const { refreshAppointments } = useAppointments();
  const refreshRequests = useRefreshAppointmentRequests();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<RequestStatus | "">("Pending");
  const [reviewId, setReviewId] = useState<number | null>(null);
  const [notice, setNotice] = useState<"Confirmed" | "Rejected">();
  const requests = useAppointmentRequests(page, pageSize, status || undefined);
  const pending = useAppointmentRequests(1, 1, "Pending");
  const pendingTotal = status === "Pending" ? requests.data?.total : pending.data?.total;

  function processed(result: "Confirmed" | "Rejected") {
    setReviewId(null);
    setNotice(result);
    if (page > 1 && requests.data?.items.length === 1 && status === "Pending") setPage(page - 1);
    void refreshRequests();
    if (result === "Confirmed") void refreshAppointments();
  }

  return <>
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 p-5">
      <label className="text-sm font-medium text-slate-700">
        {t("requests.filter")}
        <select value={status} className="mt-2 block min-h-10 min-w-40 rounded-lg border border-input bg-white px-3 text-sm"
          onChange={(event) => { setStatus(event.target.value as RequestStatus | ""); setPage(1); }}>
          <option value="">{t("requests.all")}</option>
          {requestStatuses.map((value) => <option key={value} value={value}>{t(`requests.statuses.${value}`)}</option>)}
        </select>
      </label>
      {pendingTotal !== undefined && <p role="status" className="rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-900">
        {t("requests.pendingCount", { count: pendingTotal })}
      </p>}
    </div>
    {notice && <p role="status" className="px-5 pt-4 text-sm text-teal-800">{t(`requests.success.${notice}`)}</p>}
    {requests.isPending ? <p role="status" className="p-6 text-sm text-slate-500">{t("requests.loading")}</p>
      : requests.isError ? <div role="alert" className="space-y-3 p-6">
        <p className="text-sm text-destructive">{t(`requests.errors.${appointmentRequestErrorKey(requests.error)}`)}</p>
        <Button variant="outline" onClick={() => { void requests.refetch(); void pending.refetch(); }}>{t("actions.retry")}</Button>
      </div> : requests.data.items.length === 0 ? <div className="space-y-3 p-6 text-sm text-slate-600">
        <p role="status">{t("requests.empty")}</p>
        {page > 1 && <Button variant="outline" onClick={() => setPage(1)}>{t("requests.firstPage")}</Button>}
      </div> : <>
        <div role="region" aria-label={t("requests.tab")} tabIndex={0} className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
          <table className="w-full min-w-180 text-left text-sm" aria-busy={requests.isFetching}>
            <caption className="sr-only">{t("requests.tab")}</caption>
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
              <tr>{columns.map((column) => <th scope="col" key={column} className="px-5 py-3 font-medium">{t(`requests.${column}`)}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.data.items.map((item) => <tr key={item.id} className="hover:bg-slate-50/70">
                <th scope="row" className="px-5 py-4 text-left font-medium">{item.firstName} {item.lastName}</th>
                <td className="px-5 py-4 whitespace-nowrap">{item.phoneNumber}</td>
                {[item.requestedDateTime, item.createdAt].map((time, index) => <td key={index} className="px-5 py-4 whitespace-nowrap">
                  <time dateTime={time}>{formatClinicTime(time, i18n.resolvedLanguage)}</time>
                </td>)}
                <td className="px-5 py-4"><span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyles[item.status]}`}>
                  {t(`requests.statuses.${item.status}`)}
                </span></td>
                <td className="px-5 py-4"><Button variant="outline" size="sm" onClick={() => setReviewId(item.id)}>
                  {t(item.status === "Pending" ? "requests.review" : "requests.details")}
                </Button></td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <AppointmentsPagination page={requests.data.page} pageSize={requests.data.pageSize} total={requests.data.total} onPage={setPage} />
      </>}
    {reviewId !== null && <ReviewAppointmentRequestPopup id={reviewId} onClose={() => setReviewId(null)}
      onProcessed={processed} onConflict={() => { void refreshRequests(); void refreshAppointments(); }} />}
  </>;
}
