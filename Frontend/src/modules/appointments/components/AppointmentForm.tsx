import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useAppointments } from "../hooks/useAppointments";
import { appointmentErrorKey } from "../sdk/appointmentsApi";
import type { Appointment } from "../sdk/appointmentsTypes";
import { appointmentFormValues, canReschedule, toAppointmentDto, validateAppointment, type AppointmentErrors } from "../appointmentUtils";
import type { AppointmentSlotPrefill, AppointmentValues } from "../types";

interface Props {
  initialValues?: Appointment;
  slot?: AppointmentSlotPrefill;
  onSave: (values: AppointmentValues) => Promise<void>;
  onSavingChange: (saving: boolean) => void;
  onCancel: () => void;
}
const blank: AppointmentValues = { patientId: 0, doctorId: "", startTime: "", endTime: "", reason: "", notes: "" };

export default function AppointmentForm({ initialValues, slot, onSave, onCancel, onSavingChange }: Props) {
  const can = usePermissions();
  const { t } = useTranslation("appointments");
  const id = useId();
  const { patients, patientsLoading, patientsError, refreshPatients, doctorsQuery } = useAppointments();
  const [saving, setSaving] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const submitting = useRef(false);
  const [values, setValues] = useState<AppointmentValues>(() => {
    if (initialValues) return appointmentFormValues(initialValues);
    if (slot) return { ...blank, doctorId: slot.doctorId, startTime: slot.startTime.slice(0, 19), endTime: slot.endTime.slice(0, 19) };
    return { ...blank };
  });
  const [errors, setErrors] = useState<AppointmentErrors>({});
  const fields = ["patientId", "doctorId", "startTime", "endTime", "reason", "notes"] as const;
  const required = ["patientId", "doctorId", "startTime", "endTime"];
  const selectedPatient = patients.find((patient) => patient.patientId === values.patientId);
  const doctors = doctorsQuery.data;
  const selectedDoctor = doctors?.find((doctor) => doctor.id === values.doctorId);
  const doctorsUnavailable = !doctors?.length;
  const scheduleLocked = !!initialValues && !canReschedule(initialValues);
  const referencesUnavailable = !scheduleLocked && (patientsLoading || !!patientsError || !patients.length || doctorsUnavailable);

  function update(field: keyof AppointmentValues, value: string) {
    setValues((current) => ({ ...current, [field]: field === "patientId" ? Number(value) : value }));
    setErrors({});
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || referencesUnavailable) return;
    setRequestError(null);
    const nextErrors = scheduleLocked ? {} : validateAppointment(values, patients, new Date(), initialValues, slot);
    if (!scheduleLocked && values.doctorId && !selectedDoctor) nextErrors.doctorId = "validation.doctor";
    setErrors(nextErrors);
    const first = Object.keys(nextErrors)[0];
    if (first) { document.getElementById(`${id}-${first}`)?.focus(); return; }
    submitting.current = true;
    setSaving(true);
    onSavingChange(true);
    try {
      await onSave(toAppointmentDto(values, initialValues, slot));
    } catch (error: unknown) {
      setRequestError(appointmentErrorKey(error));
    } finally {
      submitting.current = false;
      setSaving(false);
      onSavingChange(false);
    }
  }
  return <form onSubmit={submit} noValidate aria-busy={saving} className="space-y-5">
    {Object.values(errors).some(Boolean) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t("validation.summary")}</p>}
    {initialValues && <p className="text-xs text-slate-500">{t(scheduleLocked ? "form.scheduleLocked" : "form.editHint")}</p>}
    {slot && <p className="text-sm text-slate-600">{t("assistant.selectedSlot")}</p>}
    {!scheduleLocked && patientsLoading && <p role="status" className="text-sm text-slate-500">{t("references.loading")}</p>}
    {!scheduleLocked && patientsError && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{t("references.error")} {t(patientsError)}</p><Button type="button" variant="outline" disabled={saving} onClick={() => void refreshPatients()}>{t("actions.retry")}</Button></div>}
    {!scheduleLocked && !patientsLoading && !patientsError && !patients.length && <p role="status" className="text-sm text-slate-500">{t("references.empty")}</p>}
    {requestError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(requestError)}</p>}
    <fieldset disabled={saving} className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">{fields.filter((field) => (field !== "reason" && field !== "notes") || can("appointments.notes.write")).map((field) => {
      const fieldId = `${id}-${field}`;
      const shared = {
        id: fieldId, name: field, value: values[field], required: required.includes(field),
        "aria-invalid": !!errors[field], "aria-describedby": errors[field] ? `${fieldId}-error` : undefined,
        className: "mt-2 min-h-10 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-destructive",
        onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => update(field, event.target.value),
      };
      return <div key={field} className={field === "reason" || field === "notes" ? "min-w-0 sm:col-span-2" : "min-w-0"}>
        <label htmlFor={fieldId} className="text-sm font-medium text-slate-700">{t(`form.${field}`)}{required.includes(field) && <span className="ml-1 text-destructive" aria-hidden="true">*</span>}</label>
        {scheduleLocked && (field === "patientId" || field === "doctorId") ? <input {...shared} readOnly value={field === "patientId"
          ? selectedPatient ? `${selectedPatient.firstName} ${selectedPatient.lastName}` : values.patientId
          : selectedDoctor?.fullName ?? t("references.doctorUnavailable")} />
          : field === "patientId" ? <SearchableSelect
            id={fieldId}
            className={shared.className}
            aria-invalid={shared["aria-invalid"]}
            aria-describedby={shared["aria-describedby"]}
            items={patients}
            value={selectedPatient}
            onValueChange={(patient) => update("patientId", String(patient?.patientId ?? 0))}
            getItemId={(patient) => patient.patientId}
            getItemLabel={(patient) => `${patient.firstName} ${patient.lastName}`}
            getItemDescription={(patient) => `#${patient.patientId}`}
            placeholder={values.patientId > 0 ? t("references.missingPatient", { id: values.patientId }) : t("form.selectPatient")}
            searchLabel={t("form.searchPatient")}
            listLabel={t("fields.patient")}
            emptyMessage={t("references.noMatchingPatients")}
            disabled={saving || !patients.length}
            required
          />
          : field === "doctorId" ? <>
            <SearchableSelect
              id={fieldId}
              className={shared.className}
              aria-invalid={shared["aria-invalid"]}
              aria-describedby={shared["aria-describedby"]}
              items={doctors ?? []}
              value={selectedDoctor}
              onValueChange={(doctor) => update("doctorId", doctor?.id ?? "")}
              getItemLabel={(doctor) => doctor.fullName}
              getItemId={(doctor) => doctor.id}
              placeholder={t(values.doctorId && doctors ? "references.doctorUnavailable" : "form.selectDoctor")}
              searchLabel={t("form.searchDoctor")}
              listLabel={t("fields.doctor")}
              emptyMessage={t("references.doctorsEmpty")}
              disabled={saving || doctorsUnavailable}
              required
            />
            {!doctors && doctorsQuery.isPending && <p role="status" className="mt-1 text-xs text-slate-500">{t("references.doctorsLoading")}</p>}
            {!doctors && doctorsQuery.isError && <div className="mt-1 space-y-2 text-xs text-destructive">
              <p role="alert">{t("references.doctorsError")}</p>
              <Button type="button" variant="outline" size="sm" disabled={doctorsQuery.isFetching} onClick={() => void doctorsQuery.refetch()}>{t("actions.retry")}</Button>
            </div>}
            {doctors?.length === 0 && <p role="status" className="mt-1 text-xs text-slate-500">{t("references.doctorsEmpty")}</p>}
          </>
          : field === "notes" ? <textarea {...shared} rows={3} />
          : field === "startTime" || field === "endTime" ? <input {...shared} type="datetime-local" step={slot ? 1 : 60} readOnly={scheduleLocked || !!slot} />
          : <input {...shared} type="text" />}
        {errors[field] && <p id={`${fieldId}-error`} className="mt-1 text-xs text-destructive">{t(errors[field])}</p>}
      </div>;
    })}</div>
    <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="outline" size="lg" onClick={onCancel}>{t("actions.cancel")}</Button><Button type="submit" size="lg" disabled={referencesUnavailable}>{t(saving ? "actions.saving" : initialValues ? "actions.saveChanges" : "actions.save")}</Button></div>
    </fieldset>
  </form>;
}
