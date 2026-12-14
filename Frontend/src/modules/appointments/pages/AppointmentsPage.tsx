import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useEffect, useState } from "react";
import { CalendarDays, Inbox, List, Plus, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import AppointmentsCalendar from "../components/AppointmentsCalendar";
import AppointmentsFilters from "../components/AppointmentsFilters";
import AppointmentsOverview from "../components/AppointmentsOverview";
import AppointmentsTable from "../components/AppointmentsTable";
import AppointmentRequestsPanel from "../components/AppointmentRequestsPanel";
import { dateKey, filterAppointments } from "../appointmentUtils";
import { useAppointments } from "../hooks/useAppointments";
import AIAppointmentAssistantPopup from "../popups/AIAppointmentAssistantPopup";
import AppointmentActionPopup from "../popups/AppointmentActionPopup";
import AppointmentDetailsPopup from "../popups/AppointmentDetailsPopup";
import CreateAppointmentPopup from "../popups/CreateAppointmentPopup";
import EditAppointmentPopup from "../popups/EditAppointmentPopup";
import type { Appointment, AppointmentStatusAction } from "../sdk/appointmentsTypes";
import type { AppointmentFilters, AppointmentSlotPrefill } from "../types";

const pageSize = 6;
const blankFilters: AppointmentFilters = { search: "", status: "", date: "" };
type Popup = { kind: "create"; slot?: AppointmentSlotPrefill } | { kind: "assistant" } | { kind: "edit" | "delete"; appointment: Appointment } |
  { kind: "details"; id: number } | { kind: "transition"; appointment: Appointment; action: AppointmentStatusAction; fromDetails?: boolean } | null;

export default function AppointmentsPage() {
  const can = usePermissions();
  const { t } = useTranslation("appointments");
  const { appointments, isLoading, error, notice, refreshAppointments, patients, patientsLoading, patientsError, refreshPatients, doctorsQuery } = useAppointments();
  useEffect(() => {
    void refreshAppointments();
    void refreshPatients();
  }, [refreshAppointments, refreshPatients]);
  const [filters, setFilters] = useState<AppointmentFilters>(blankFilters);
  const [view, setView] = useState<"list" | "calendar" | "requests">("list");
  const showRequests = view === "requests" && can("appointmentRequests.manage");
  const [page, setPage] = useState(1);
  const [popup, setPopup] = useState<Popup>(null);
  const now = new Date();
  const today = dateKey(now);
  const filtered = filterAppointments(appointments, filters, patients, doctorsQuery.data);
  const calendarAppointments = filterAppointments(appointments, { ...filters, date: "" }, patients, doctorsQuery.data).reverse();
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  function changeFilters(next: AppointmentFilters) { setFilters(next); setPage(1); }
  function closePopup() { setPopup(null); }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1><p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p></div>
      {can("appointments.create") && <div className="flex flex-wrap gap-2">
        <Button size="lg" variant="outline" onClick={() => setPopup({ kind: "assistant" })}>
          <Sparkles aria-hidden="true" className="text-teal-700" />{t("assistant.open")}
        </Button>
        <Button size="lg" onClick={() => setPopup({ kind: "create" })}><Plus aria-hidden="true" />{t("actions.new")}</Button>
      </div>}
    </div>
    {!showRequests && <>
      {patientsLoading && <p role="status" className="text-sm text-slate-500">{t("references.loading")}</p>}
      {patientsError && <div role="alert" className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><p>{t("references.error")} {t(patientsError)}</p><Button variant="outline" onClick={() => void refreshPatients()}>{t("actions.retry")}</Button></div>}
      {!isLoading && !error && <AppointmentsOverview appointments={appointments} now={now} />}
      {notice && <p role="status" className="text-sm text-teal-800">{t(notice)}</p>}
    </>}
    <section aria-label={t(showRequests ? "requests.tab" : "table.label")} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="space-y-5 border-b border-slate-200 p-5">
        <div role="group" aria-label={t("views.label")} className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
          <Button variant={view === "list" ? "default" : "ghost"} aria-pressed={view === "list"} onClick={() => setView("list")}><List aria-hidden="true" />{t("views.list")}</Button>
          <Button variant={view === "calendar" ? "default" : "ghost"} aria-pressed={view === "calendar"} onClick={() => setView("calendar")}><CalendarDays aria-hidden="true" />{t("views.calendar")}</Button>
          {can("appointmentRequests.manage") && <Button variant={showRequests ? "default" : "ghost"} aria-pressed={showRequests} onClick={() => setView("requests")}><Inbox aria-hidden="true" />{t("requests.tab")}</Button>}
        </div>
        {!showRequests && <AppointmentsFilters filters={filters} onChange={changeFilters} onClear={() => changeFilters(blankFilters)} />}
      </div>
      {showRequests ? <AppointmentRequestsPanel /> : isLoading ? <p role="status" className="p-6 text-sm text-slate-500">{t("loading")}</p> : error ?
        <div role="alert" className="space-y-3 p-6"><p className="text-sm text-destructive">{t(error)}</p><Button variant="outline" onClick={() => void refreshAppointments()}>{t("actions.retry")}</Button></div> :
      view !== "calendar" ? <AppointmentsTable
        appointments={filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)}
        total={filtered.length} page={currentPage} pageSize={pageSize} onPage={setPage}
        onDetails={(appointment) => setPopup({ kind: "details", id: appointment.appointmentId })}
        onEdit={(appointment) => setPopup({ kind: "edit", appointment })}
        onDelete={(appointment) => setPopup({ kind: "delete", appointment })}
        onTransition={(appointment, action) => setPopup({ kind: "transition", appointment, action })}
        onClear={() => changeFilters(blankFilters)} filtered={!!(filters.search || filters.status || filters.date)} />
        : <AppointmentsCalendar appointments={calendarAppointments} selectedDate={filters.date || today} today={today} onSelectDate={(date) => changeFilters({ ...filters, date })} onDetails={(a) => setPopup({ kind: "details", id: a.appointmentId })} />}
    </section>
    {popup?.kind === "assistant" && can("appointments.create") && <AIAppointmentAssistantPopup onClose={closePopup}
      onSelectSlot={(slot) => setPopup({ kind: "create", slot })} onOpenManual={() => setPopup({ kind: "create" })} />}
    {popup?.kind === "create" && <CreateAppointmentPopup slot={popup.slot} onClose={closePopup} />}
    {popup?.kind === "edit" && <EditAppointmentPopup key={popup.appointment.appointmentId} appointment={popup.appointment} onClose={closePopup} />}
    {popup?.kind === "delete" && <AppointmentActionPopup appointment={popup.appointment} onClose={closePopup} />}
    {popup?.kind === "transition" && <AppointmentActionPopup appointment={popup.appointment} action={popup.action} onClose={closePopup}
      onSuccess={popup.action === "check-in" && popup.fromDetails ? () => setPopup({ kind: "details", id: popup.appointment.appointmentId }) : undefined} />}
    {popup?.kind === "details" && <AppointmentDetailsPopup key={popup.id} appointmentId={popup.id} onClose={closePopup} onTransition={(appointment, action) => setPopup({ kind: "transition", appointment, action, fromDetails: true })} onDelete={(a) => setPopup({ kind: "delete", appointment: a })} onEdit={(a) => setPopup({ kind: "edit", appointment: a })} />}
  </div>;
}
