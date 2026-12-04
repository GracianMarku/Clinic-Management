import { useAuthSession } from "@/modules/auth/hooks/useAuthSession";
import { useCanManageClinicalRecord, usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { getAppointments } from "../../appointments/sdk/appointmentsApi";
import { isAppointmentReadyForVisit, toLocalDateTime } from "../../appointments/appointmentUtils";
import type { Appointment } from "../../appointments/sdk/appointmentsTypes";
import { useVisitResource, useVisits } from "../hooks/useVisits";
import VisitPopupFrame from "../popups/VisitPopupFrame";
import { visitErrorKey } from "../sdk/visitsApi";
import type { UpdateVisitDto, Visit } from "../sdk/visitsTypes";
import { clinicalFields, clinicalKeys, formatVisitDate, initialVisit, isVisitId, toVisitDto, validateVisit, vitalKeys, vitalRanges } from "../visitUtils";
import VisitPatientAllergies from "./VisitPatientAllergies";

const controlClass = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:bg-slate-50";

interface Props {
  title: string;
  original?: Visit;
  appointment?: Appointment;
  onClose: () => void;
  onSave: (dto: UpdateVisitDto) => Promise<Visit>;
  onSaved?: (visit: Visit) => void;
}

export default function VisitForm({ title, original, appointment, onClose, onSave, onSaved }: Props) {
  const can = usePermissions();
  const canManage = useCanManageClinicalRecord();
  const { t, i18n } = useTranslation("visits");
  const { patients, doctorsQuery } = useVisits();
  const [withAppointment, setWithAppointment] = useState(!original);
  const pickingAppointment = !original && !appointment && withAppointment;
  const appointments = useVisitResource(!original && !appointment ? getAppointments : undefined);
  const session = useAuthSession();
  const ownDoctor = !can("clinical.manageAny");
  const [values, setValues] = useState(() => ({
    ...initialVisit(original),
    doctorId: appointment?.doctorId ?? original?.doctorId ?? (ownDoctor ? session?.identityId ?? "" : ""),
    ...(appointment ? { patientId: appointment.patientId, appointmentId: appointment.appointmentId, visitDate: toLocalDateTime(appointment.startTime) } : {}),
  }));
  const [errors, setErrors] = useState<ReturnType<typeof validateVisit>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const formId = useId();
  const patientId = isVisitId(values.patientId) ? values.patientId : undefined;
  const eligibleAppointments = (appointments.data ?? []).filter((record) =>
    isAppointmentReadyForVisit(record) && canManage("visits.create", record.doctorId));
  const availableAppointments = eligibleAppointments.filter((record) => record.patientId === values.patientId);
  const patientIds = new Set(patients.data?.keys());
  if (pickingAppointment) eligibleAppointments.forEach(({ patientId }) => patientIds.add(patientId));
  const noAvailableAppointments = pickingAppointment && !appointments.isLoading && !appointments.error &&
    (patientId === undefined ? !eligibleAppointments.length : !availableAppointments.length);
  const patientOptions = Array.from(patientIds, (id) => ({ patientId: id, fullName: patients.data?.get(id) ?? t("patientId", { id }) }))
    .sort((first, second) => first.fullName.localeCompare(second.fullName, i18n.language));
  const selectedPatient = patientOptions.find((patient) => patient.patientId === values.patientId);
  const doctors = doctorsQuery.data;
  const selectedDoctor = doctors?.find((doctor) => doctor.id === values.doctorId);
  const lockedPatient = values.appointmentId !== null || (ownDoctor && !!original);
  const lockedDoctor = ownDoctor || withAppointment || original?.appointmentId != null;

  function setField<Field extends keyof UpdateVisitDto>(field: Field, value: UpdateVisitDto[Field]) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function selectAppointment(id: number) {
    const selected = availableAppointments.find((record) => record.appointmentId === id);
    setValues((previous) => ({
      ...previous,
      appointmentId: selected?.appointmentId ?? null,
      doctorId: selected?.doctorId ?? (ownDoctor ? session?.identityId ?? "" : ""),
      visitDate: selected ? toLocalDateTime(selected.startTime) : initialVisit().visitDate,
    }));
    setErrors((previous) => ({ ...previous, appointmentId: undefined, doctorId: undefined, visitDate: undefined }));
  }

  function changeMode(linked: boolean) {
    setWithAppointment(linked);
    setValues((previous) => ({
      ...previous, appointmentId: null, patientId: 0,
      doctorId: ownDoctor ? session?.identityId ?? "" : "", visitDate: initialVisit().visitDate,
    }));
    setErrors({});
    setError(undefined);
  }

  function field(name: keyof UpdateVisitDto, render: (attributes: { id: string; className: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode, hint?: string, bounds?: { min: number; max: number }) {
    const id = `${formId}-${name}`;
    const message = errors[name];
    return <div key={name} className="min-w-0">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">{t(`fields.${name}`)}</label>
      {render({ id, className: controlClass, "aria-invalid": !!message, "aria-describedby": [hint && `${id}-hint`, message && `${id}-error`].filter(Boolean).join(" ") || undefined })}
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-slate-500">{hint}</p>}
      {message && <p id={`${id}-error`} className="mt-1 text-xs text-destructive">{t(message, bounds ?? {})}</p>}
    </div>;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    // A portaled allergy form has its own submit handler.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const next: UpdateVisitDto = { ...values, status: original?.status ?? (submitter?.getAttribute("value") === "Completed" ? "Completed" : "Draft") };
    for (const name of vitalKeys) {
      const input = form.elements.namedItem(name);
      const value = fields.get(name);
      next[name] = input instanceof HTMLInputElement && input.validity.badInput ? Number.NaN : value ? Number(value) : null;
    }
    const problems = validateVisit(next);
    if (!original && withAppointment && (next.appointmentId === null ||
      (!appointment && (appointments.isLoading || appointments.error || !availableAppointments.some((record) => record.appointmentId === next.appointmentId))))) {
      problems.appointmentId = "validation.appointment";
      if (next.appointmentId === null) delete problems.doctorId;
    }
    setErrors(problems);
    setError(undefined);
    const firstProblem = Object.keys(problems)[0];
    if (firstProblem) {
      const input = form.querySelector<HTMLElement>(`[id="${formId}-${firstProblem}"]`);
      input?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      const selectedAppointment = appointment ?? availableAppointments.find((record) => record.appointmentId === next.appointmentId);
      const saved = await onSave(toVisitDto(next, original?.visitDate ?? selectedAppointment?.startTime));
      if (!form.isConnected) return;
      onSaved?.(saved);
      onClose();
    } catch (failure) {
      if (form.isConnected) {
        const message = visitErrorKey(failure);
        setError(message);
        if (pickingAppointment && (message === "errors.appointmentTaken" || message === "errors.appointmentStatus" || message === "errors.conflict")) {
          selectAppointment(0);
          appointments.refresh();
        }
      }
    } finally {
      submitting.current = false;
      if (form.isConnected) setBusy(false);
    }
  }

  return <VisitPopupFrame title={title} description={t("form.description")} onClose={onClose} busy={busy}>
    <form onSubmit={(event) => void submit(event)} noValidate aria-busy={busy} className="space-y-5">
      {!original && !appointment && <fieldset disabled={busy} className="flex flex-wrap gap-4">
        <legend className="mb-2 text-sm font-semibold">{t("form.mode")}</legend>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="visitMode" checked={withAppointment} onChange={() => changeMode(true)} />{t("form.withAppointment")}</label>
        <label className="flex items-center gap-2 text-sm"><input type="radio" name="visitMode" checked={!withAppointment} onChange={() => changeMode(false)} />{t("form.withoutAppointment")}</label>
      </fieldset>}
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        {field("patientId", (attributes) =>
          lockedPatient ? <input {...attributes} readOnly value={patients.data?.get(values.patientId) ?? t("patientId", { id: values.patientId })} /> : <SearchableSelect
            {...attributes}
            items={patientOptions}
            value={selectedPatient}
            onValueChange={(patient) => setField("patientId", patient?.patientId ?? 0)}
            getItemId={(patient) => patient.patientId}
            getItemLabel={(patient) => patient.fullName}
            getItemDescription={(patient) => `#${patient.patientId}`}
            placeholder={values.patientId ? t("patientId", { id: values.patientId }) : t("form.selectPatient")}
            searchLabel={t("form.searchPatient")}
            listLabel={t("fields.patientId")}
            emptyMessage={t("references.noMatchingPatients")}
            disabled={busy || !patientOptions.length}
            required
          />, !lockedPatient && patients.isLoading ? t("form.loadingPatients") :
          !lockedPatient && !patients.error && !patientOptions.length ? t("form.noPatients") : undefined)}
        {pickingAppointment && field("appointmentId", (attributes) => <select {...attributes} disabled={!values.patientId || appointments.isLoading || !!appointments.error} value={values.appointmentId ?? ""} onChange={(event) => selectAppointment(Number(event.target.value))}>
          <option value="">{t("form.selectAppointment")}</option>
          {availableAppointments.map((record) => <option key={record.appointmentId} value={record.appointmentId}>{t("appointmentId", { id: record.appointmentId })} · {formatVisitDate(record.startTime, i18n.language, t("notProvided"))}</option>)}
        </select>, appointments.isLoading ? t("form.loadingAppointments") : noAvailableAppointments ? t("form.noAvailableAppointments") : undefined)}
        {values.appointmentId !== null && !pickingAppointment && field("appointmentId", (attributes) =>
          <input {...attributes} readOnly value={t("appointmentId", { id: values.appointmentId })} />)}
        {field("doctorId", (attributes) => lockedDoctor ? <input {...attributes} readOnly value={values.doctorId
          ? selectedDoctor?.fullName ?? (ownDoctor ? session?.email : values.doctorId) ?? values.doctorId
          : ""} /> : <>
          <SearchableSelect
            {...attributes}
            items={doctors ?? []}
            value={selectedDoctor}
            onValueChange={(doctor) => setField("doctorId", doctor?.id ?? "")}
            getItemId={(doctor) => doctor.id}
            getItemLabel={(doctor) => doctor.fullName}
            placeholder={t(values.doctorId && !doctorsQuery.isPending ? "references.doctorUnavailable" : "form.selectDoctor")}
            searchLabel={t("form.searchDoctor")}
            listLabel={t("fields.doctorId")}
            emptyMessage={t("references.doctorsEmpty")}
            disabled={busy || !doctors?.length}
            required
          />
          {!doctors && doctorsQuery.isPending && <p role="status" className="mt-1 text-xs text-slate-500">{t("references.doctorsLoading")}</p>}
          {!doctors && doctorsQuery.isError && <div className="mt-1 space-y-2 text-xs text-destructive">
            <p role="alert">{t("references.doctorsError")}</p>
            <Button type="button" variant="outline" size="sm" disabled={doctorsQuery.isFetching} onClick={() => void doctorsQuery.refetch()}>{t("actions.retry")}</Button>
          </div>}
          {doctors?.length === 0 && <p role="status" className="mt-1 text-xs text-slate-500">{t("references.doctorsEmpty")}</p>}
        </>)}
        {field("visitDate", (attributes) => <input
          {...attributes}
          type="datetime-local"
          step={60}
          required
          value={values.visitDate}
          onChange={(event) => setField("visitDate", event.target.value.slice(0, 16))}
        />)}
        {original && field("status", (attributes) => <input {...attributes} readOnly value={t(`status.${original.status}`)} />)}
      </fieldset>
      {([ [patients, "form.patientError", !lockedPatient], [appointments, "form.appointmentError", pickingAppointment] ] as const).map(([resource, label, enabled]) => enabled && resource.error &&
        <div key={label} role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          {t(label)} {t(resource.error)} <Button type="button" variant="outline" disabled={busy} onClick={resource.refresh}>{t("actions.retry")}</Button>
        </div>)}
      {noAvailableAppointments && <Button type="button" variant="outline" size="sm" disabled={busy} onClick={appointments.refresh}>{t("form.refreshAppointments")}</Button>}
      {patientId !== undefined && <VisitPatientAllergies key={patientId} patientId={patientId} disabled={busy} />}
      <fieldset disabled={busy} className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <legend className="pr-2 text-sm font-semibold">{t("sections.clinical")}</legend>
        {clinicalKeys.map((name) => field(name, (attributes) => <textarea {...attributes} rows={3} maxLength={clinicalFields[name]} value={values[name] ?? ""} onChange={(event) => setField(name, event.target.value)} />))}
      </fieldset>
      <fieldset disabled={busy} className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <legend className="pr-2 text-sm font-semibold">{t("sections.vitals")}</legend>
        {field("bloodPressure", (attributes) => <input {...attributes} maxLength={20} value={values.bloodPressure ?? ""} onChange={(event) => setField("bloodPressure", event.target.value)} />)}
        {vitalKeys.map((name) => {
          const [min, max] = vitalRanges[name];
          return field(name, (attributes) => <input {...attributes} name={name} type="number" min={min} max={max} step={name === "temperature" ? "any" : 1} defaultValue={values[name] ?? ""} />, undefined, { min, max });
        })}
      </fieldset>
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(error)}</p>}
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
        {original ? <Button type="submit" disabled={busy}>{t(busy ? "actions.saving" : "actions.save")}</Button> : <>
          <Button type="submit" value="Draft" variant="outline" disabled={busy}>{t(busy ? "actions.saving" : "actions.saveDraft")}</Button>
          <Button type="submit" value="Completed" disabled={busy}>{t("actions.complete")}</Button>
        </>}
      </div>
    </form>
  </VisitPopupFrame>;
}
