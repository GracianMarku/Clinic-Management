import { useState } from "react";
import { CalendarDays, Info, List, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import AppointmentsCalendar from "../components/AppointmentsCalendar";
import AppointmentsFilters from "../components/AppointmentsFilters";
import AppointmentsOverview from "../components/AppointmentsOverview";
import AppointmentsTable from "../components/AppointmentsTable";
import { dateKey, filterAppointments } from "../appointmentUtils";
import { demoNow, mockAppointments } from "../data/mockAppointments";
import AppointmentDetailsPopup from "../popups/AppointmentDetailsPopup";
import CreateAppointmentPopup from "../popups/CreateAppointmentPopup";
import EditAppointmentPopup from "../popups/EditAppointmentPopup";
import type { Appointment, AppointmentFilters, AppointmentValues } from "../types";

const pageSize = 6;
const blankFilters: AppointmentFilters = { search: "", status: "", date: "" };
type Popup = { kind: "create" } | { kind: "edit" | "details"; id: string } | null;

export default function AppointmentsPage() {
  const { t, i18n } = useTranslation("appointments");
  const [appointments, setAppointments] = useState<Appointment[]>(() => structuredClone(mockAppointments));
  const [filters, setFilters] = useState<AppointmentFilters>(blankFilters);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [page, setPage] = useState(1);
  const [popup, setPopup] = useState<Popup>(null);
  const [feedback, setFeedback] = useState<"created" | "updated" | null>(null);
  const today = dateKey(demoNow);
  const filtered = filterAppointments(appointments, filters);
  const calendarAppointments = filterAppointments(appointments, { ...filters, date: "" });
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const selected = popup && "id" in popup ? appointments.find((a) => a.id === popup.id) ?? null : null;
  function changeFilters(next: AppointmentFilters) { setFilters(next); setPage(1); }
  function closePopup() { setPopup(null); }
  function create(values: AppointmentValues) {
    const created: Appointment = { ...values, id: `DEMO-${crypto.randomUUID().slice(0, 8)}` };
    const next = [...appointments, created];
    setAppointments(next);
    changeFilters(blankFilters);
    setView("list");
    setPage(Math.floor(filterAppointments(next, blankFilters).findIndex((a) => a.id === created.id) / pageSize) + 1);
    setFeedback("created");
    closePopup();
  }
  function edit(id: string, values: AppointmentValues) {
    setAppointments((current) => current.map((a) => a.id === id ? { ...values, id } : a));
    setFeedback("updated");
    closePopup();
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1><p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p></div>
      <Button size="lg" onClick={() => setPopup({ kind: "create" })}><Plus aria-hidden="true" />{t("actions.new")}</Button>
    </div>
    <div className="flex items-start gap-2 rounded-lg border border-teal-100 bg-teal-50/60 px-4 py-3 text-xs leading-5 text-teal-800"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><p>{t("demoNotice")} <span>{t("demoDate", { date: new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "long" }).format(demoNow) })}</span></p></div>
    <AppointmentsOverview appointments={appointments} now={demoNow} />
    {feedback && <p role="status" className="text-sm text-teal-800">{t(`feedback.${feedback}`)}</p>}
    <section aria-label={t("table.label")} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="space-y-5 border-b border-slate-200 p-5">
        <div role="group" aria-label={t("views.label")} className="inline-flex max-w-full gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
          <Button variant={view === "list" ? "default" : "ghost"} aria-pressed={view === "list"} onClick={() => setView("list")}><List aria-hidden="true" />{t("views.list")}</Button>
          <Button variant={view === "calendar" ? "default" : "ghost"} aria-pressed={view === "calendar"} onClick={() => setView("calendar")}><CalendarDays aria-hidden="true" />{t("views.calendar")}</Button>
        </div>
        <AppointmentsFilters filters={filters} onChange={changeFilters} onClear={() => changeFilters(blankFilters)} />
      </div>
      {view === "list" ? <AppointmentsTable appointments={filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)} total={filtered.length} page={currentPage} pageSize={pageSize} onPage={setPage} onDetails={(a) => setPopup({ kind: "details", id: a.id })} onEdit={(a) => setPopup({ kind: "edit", id: a.id })} onClear={() => changeFilters(blankFilters)} filtered={!!(filters.search || filters.status || filters.date)} />
        : <AppointmentsCalendar appointments={calendarAppointments} selectedDate={filters.date || today} today={today} onSelectDate={(date) => changeFilters({ ...filters, date })} onDetails={(a) => setPopup({ kind: "details", id: a.id })} />}
    </section>
    {popup?.kind === "create" && <CreateAppointmentPopup open onClose={closePopup} onSave={create} />}
    {popup?.kind === "edit" && <EditAppointmentPopup appointment={selected} onClose={closePopup} onSave={edit} />}
    {popup?.kind === "details" && <AppointmentDetailsPopup appointment={selected} onClose={closePopup} onEdit={(a) => setPopup({ kind: "edit", id: a.id })} />}
  </div>;
}
