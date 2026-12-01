import { useAuthSession } from "@/modules/auth/hooks/useAuthSession";
import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { getAppointments } from "../../appointments/sdk/appointmentsApi";
import { usePatientAllergies } from "../../patients/hooks/usePatientAllergies";
import { allergySeverity } from "../../patients/patientAllergyUtils";
import PatientAllergyPopup from "../../patients/popups/PatientAllergyPopup";
import { useVisitResource, useVisits } from "../hooks/useVisits";
import VisitPopupFrame from "../popups/VisitPopupFrame";
import { visitErrorKey } from "../sdk/visitsApi";
import { visitStatuses, type CreateVisitDto, type Visit, type VisitStatus } from "../sdk/visitsTypes";
import { clinicalFields, clinicalKeys, formatVisitDate, initialVisit, isVisitId, toVisitDto, validateVisit, vitalKeys, vitalRanges } from "../visitUtils";
import VisitPatientAllergies from "./VisitPatientAllergies";

const controlClass = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:bg-slate-50";

interface Props {
  title: string;
  original?: Visit;
  onClose: () => void;
  onSave: (dto: CreateVisitDto) => Promise<Visit>;
  onSaved?: (visit: Visit) => void;
}

export default function VisitForm({ title, original, onClose, onSave, onSaved }: Props) {
  const can = usePermissions();
  const { t, i18n } = useTranslation("visits");
  const { visits, patients, doctorsQuery } = useVisits();
  const appointments = useVisitResource(getAppointments);
  const session = useAuthSession();
  const ownDoctor = !can("clinical.manageAny");
  const [values, setValues] = useState(() => ({
    ...initialVisit(original),
    doctorId: ownDoctor ? session?.identityId ?? "" : original?.doctorId ?? "",
  }));
  const [addingAllergy, setAddingAllergy] = useState(false);
  const [errors, setErrors] = useState<ReturnType<typeof validateVisit>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const formId = useId();
  const patientId = isVisitId(values.patientId) ? values.patientId : undefined;
  const allergies = usePatientAllergies(can("allergies.read") ? patientId : undefined);
  const hasSevereAllergies = allergies.data?.some((allergy) => allergySeverity(allergy.severity) === "Severe");
  const severeWarningId = `${formId}-severe-allergies`;
  const linkedIds = new Set(visits.data?.filter((visit) => visit.visitId !== original?.visitId).map((visit) => visit.appointmentId));
  const availableAppointments = appointments.data?.filter((appointment) => appointment.patientId === values.patientId && appointment.doctorId === values.doctorId &&
    !linkedIds.has(appointment.appointmentId) && (!ownDoctor || (appointment.status !== "Cancelled" && appointment.status !== "NoShow"))) ?? [];
  const patientOptions = [...(patients.data ?? [])].map(([patientId, fullName]) => ({ patientId, fullName }))
    .sort((first, second) => first.fullName.localeCompare(second.fullName, i18n.language));
  const selectedPatient = patientOptions.find((patient) => patient.patientId === values.patientId);
  const doctors = doctorsQuery.data;
  const selectedDoctor = doctors?.find((doctor) => doctor.id === values.doctorId);

  function setField<Field extends keyof CreateVisitDto>(field: Field, value: CreateVisitDto[Field]) {
    setValues((previous) => ({ ...previous, [field]: value, ...((field === "patientId" || field === "doctorId") ? { appointmentId: null } : {}) }));
    setErrors((previous) => ({ ...previous, [field]: undefined, ...((field === "patientId" || field === "doctorId") ? { appointmentId: undefined } : {}) }));
  }

  function field(name: keyof CreateVisitDto, render: (attributes: { id: string; className: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode, hint?: string, bounds?: { min: number; max: number }) {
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
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const next = { ...values, doctorId: ownDoctor ? session?.identityId ?? "" : values.doctorId };
    for (const name of vitalKeys) {
      const input = form.elements.namedItem(name);
      const value = fields.get(name);
      next[name] = input instanceof HTMLInputElement && input.validity.badInput ? Number.NaN : value ? Number(value) : null;
    }
    const problems = validateVisit(next);
    if (next.appointmentId !== null && next.appointmentId !== original?.appointmentId && !availableAppointments.some((appointment) => appointment.appointmentId === next.appointmentId)) {
      problems.appointmentId = "validation.appointment";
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
      const saved = await onSave(toVisitDto(next, original));
      if (!form.isConnected) return;
      onSaved?.(saved);
      onClose();
    } catch (failure) {
      if (form.isConnected) setError(visitErrorKey(failure));
    } finally {
      submitting.current = false;
      if (form.isConnected) setBusy(false);
    }
  }

  const originalAppointmentAvailable = availableAppointments.some((item) => item.appointmentId === values.appointmentId);

  return <VisitPopupFrame title={title} description={t("form.description")} onClose={onClose} busy={busy}>
    <form onSubmit={(event) => void submit(event)} noValidate aria-busy={busy} className="space-y-5">
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        {field("patientId", (attributes) => <>
          <SearchableSelect
            {...attributes}
            aria-describedby={hasSevereAllergies ? [attributes["aria-describedby"], severeWarningId].filter(Boolean).join(" ") : attributes["aria-describedby"]}
            items={patientOptions}
            value={selectedPatient}
            onValueChange={(patient) => {
              const nextPatientId = patient?.patientId ?? 0;
              if (nextPatientId !== values.patientId) {
                setAddingAllergy(false);
                setField("patientId", nextPatientId);
              }
            }}
            getItemId={(patient) => patient.patientId}
            getItemLabel={(patient) => patient.fullName}
            getItemDescription={(patient) => `#${patient.patientId}`}
            placeholder={values.patientId ? t("patientId", { id: values.patientId }) : t("form.selectPatient")}
            searchLabel={t("form.searchPatient")}
            listLabel={t("fields.patientId")}
            emptyMessage={t("references.noMatchingPatients")}
            disabled={busy || !patientOptions.length || (ownDoctor && !!original)}
            required
          />
          {hasSevereAllergies && <p id={severeWarningId} role="alert" className="mt-2 flex items-start gap-1.5 rounded-md bg-red-50 px-2 py-1.5 text-xs font-medium text-red-800">
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />{t("patientAllergies.severeWarning")}
          </p>}
        </>, patients.isLoading ? t("form.loadingPatients") : !patients.error && !patientOptions.length ? t("form.noPatients") : undefined)}
        {field("doctorId", (attributes) => ownDoctor ? <input {...attributes} readOnly value={selectedDoctor?.fullName ?? session?.email ?? ""} /> : <>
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
        {field("appointmentId", (attributes) => <select {...attributes} disabled={!values.patientId} value={values.appointmentId ?? ""} onChange={(event) => setField("appointmentId", Number(event.target.value) || null)}>
          <option value="">{t("form.noAppointment")}</option>
          {values.appointmentId !== null && !originalAppointmentAvailable && <option value={values.appointmentId}>{t("appointmentId", { id: values.appointmentId })}</option>}
          {availableAppointments.map((appointment) => <option key={appointment.appointmentId} value={appointment.appointmentId}>{t("appointmentId", { id: appointment.appointmentId })} · {formatVisitDate(appointment.startTime, i18n.language, t("notProvided"))}</option>)}
        </select>, appointments.isLoading ? t("form.loadingAppointments") : values.patientId && !appointments.error && !availableAppointments.length && values.appointmentId === null ? t("form.noAvailableAppointments") : undefined)}
        {field("visitDate", (attributes) => <input {...attributes} type="datetime-local" step="0.001" required value={values.visitDate} onChange={(event) => setField("visitDate", event.target.value)} />)}
        {field("status", (attributes) => <select {...attributes} required value={values.status} onChange={(event) => setField("status", event.target.value as VisitStatus)}>
          {visitStatuses.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
        </select>)}
      </fieldset>
      {([ [patients, "form.patientError"], [appointments, "form.appointmentError"] ] as const).map(([resource, label]) => resource.error &&
        <div key={label} role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          {t(label)} {t(resource.error)} <Button type="button" variant="outline" disabled={busy} onClick={resource.refresh}>{t("actions.retry")}</Button>
        </div>)}
      <fieldset disabled={busy} className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <legend className="pr-2 text-sm font-semibold">{t("sections.clinical")}</legend>
        {clinicalKeys.map((name) => field(name, (attributes) => <textarea {...attributes} rows={3} maxLength={clinicalFields[name]} value={values[name] ?? ""} onChange={(event) => setField(name, event.target.value)} />))}
        {can("allergies.read") && <VisitPatientAllergies selected={patientId !== undefined} allergies={allergies} onAdd={can("allergies.create") ? () => setAddingAllergy(true) : undefined} />}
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
        <Button type="submit" disabled={busy}>{t(busy ? "actions.saving" : "actions.save")}</Button>
      </div>
    </form>
    {can("allergies.create") && addingAllergy && patientId !== undefined && <PatientAllergyPopup patientId={patientId} onClose={() => setAddingAllergy(false)} />}
  </VisitPopupFrame>;
}
