import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { Doctor } from "../../users/sdk/usersTypes";
import { useAppointments } from "../hooks/useAppointments";
import { appointmentErrorKey } from "../sdk/appointmentsApi";
import { AppointmentStatus, appointmentStatuses, type Appointment } from "../sdk/appointmentsTypes";
import { appointmentFormValues, toAppointmentDto, validateAppointment, type AppointmentErrors } from "../appointmentUtils";
import type { AppointmentValues } from "../types";

interface Props {
  initialValues?: Appointment;
  onSave: (values: AppointmentValues) => Promise<void>;
  onSavingChange: (saving: boolean) => void;
  onCancel: () => void;
}
const blank: AppointmentValues = { patientId: 0, doctorId: "", startTime: "", endTime: "", status: AppointmentStatus.Scheduled, reason: "", notes: "" };

export default function AppointmentForm({ initialValues, onSave, onCancel, onSavingChange }: Props) {
  const { t } = useTranslation("appointments");
  const id = useId();
  const { patients, patientsLoading, patientsError, refreshPatients, doctorsQuery } = useAppointments();
  const [saving, setSaving] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const submitting = useRef(false);
  const [values, setValues] = useState<AppointmentValues>(() => initialValues ? appointmentFormValues(initialValues) : { ...blank });
  const [errors, setErrors] = useState<AppointmentErrors>({});
  const fields = ["patientId", "doctorId", "startTime", "endTime", "status", "reason", "notes"] as const;
  const required = ["patientId", "doctorId", "startTime", "endTime", "status"];
  const doctors = doctorsQuery.data;
  const selectedDoctor = doctors?.find((doctor) => doctor.id === values.doctorId);
  const doctorsUnavailable = !doctors?.length;

  function update(field: keyof AppointmentValues, value: string) {
    if (field === "status") {
      const status = appointmentStatuses.find((item) => item === value);
      if (status) setValues((current) => ({ ...current, status }));
    } else {
      setValues((current) => ({ ...current, [field]: field === "patientId" ? Number(value) : value }));
    }
    setErrors({});
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || patientsLoading || patientsError || doctorsUnavailable) return;
    setRequestError(null);
    const nextErrors = validateAppointment(values, patients, new Date(), initialValues);
    if (values.doctorId && !selectedDoctor) nextErrors.doctorId = "validation.doctor";
    setErrors(nextErrors);
    const first = Object.keys(nextErrors)[0];
    if (first) { document.getElementById(`${id}-${first}`)?.focus(); return; }
    submitting.current = true;
    setSaving(true);
    onSavingChange(true);
    try {
      await onSave(toAppointmentDto(values, initialValues));
    } catch (error: unknown) {
      setRequestError(appointmentErrorKey(error));
    } finally {
      submitting.current = false;
      setSaving(false);
      onSavingChange(false);
    }
  }
  return <form onSubmit={submit} noValidate aria-busy={saving} className="space-y-5">
    <p className="text-xs text-slate-500">{t("form.requiredHint", { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone })}</p>
    {Object.values(errors).some(Boolean) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t("validation.summary")}</p>}
    {initialValues && <p className="text-xs text-slate-500">{t("form.editHint")}</p>}
    {patientsLoading && <p role="status" className="text-sm text-slate-500">{t("references.loading")}</p>}
    {patientsError && <div role="alert" className="space-y-2 text-sm text-destructive"><p>{t("references.error")} {t(patientsError)}</p><Button type="button" variant="outline" disabled={saving} onClick={() => void refreshPatients()}>{t("actions.retry")}</Button></div>}
    {!patientsLoading && !patientsError && !patients.length && <p role="status" className="text-sm text-slate-500">{t("references.empty")}</p>}
    {requestError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(requestError)}</p>}
    <fieldset disabled={saving} className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">{fields.map((field) => {
      const fieldId = `${id}-${field}`;
      const shared = {
        id: fieldId, name: field, value: values[field], required: required.includes(field),
        "aria-invalid": !!errors[field], "aria-describedby": errors[field] ? `${fieldId}-error` : undefined,
        className: "mt-2 min-h-10 w-full min-w-0 rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-destructive",
        onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => update(field, event.target.value),
      };
      return <div key={field} className={field === "reason" || field === "notes" ? "min-w-0 sm:col-span-2" : "min-w-0"}>
        <label htmlFor={fieldId} className="text-sm font-medium text-slate-700">{t(`form.${field}`)}{required.includes(field) && <span className="ml-1 text-destructive" aria-hidden="true">*</span>}</label>
        {field === "patientId" ? <select {...shared}><option value={0}>{t("form.selectPatient")}</option>{values.patientId > 0 && !patients.some((p) => p.patientId === values.patientId) && <option value={values.patientId}>{t("references.missingPatient", { id: values.patientId })}</option>}{patients.map((p) => <option key={p.patientId} value={p.patientId}>{p.firstName} {p.lastName} (#{p.patientId})</option>)}</select>
          : field === "doctorId" ? <>
            <Combobox.Root
              items={doctors ?? []}
              value={selectedDoctor ?? null}
              onValueChange={(doctor) => update("doctorId", doctor?.id ?? "")}
              itemToStringLabel={(doctor) => doctor.fullName}
              itemToStringValue={(doctor) => doctor.id}
              isItemEqualToValue={(item, value) => item.id === value.id}
              disabled={saving || doctorsUnavailable}
              required
            >
              <Combobox.Trigger
                id={fieldId}
                type="button"
                className={`${shared.className} flex items-center justify-between gap-2 text-left disabled:opacity-60`}
                aria-invalid={shared["aria-invalid"]}
                aria-describedby={shared["aria-describedby"]}
              >
                <span className="truncate">
                  {selectedDoctor?.fullName ?? t(values.doctorId && doctors ? "references.doctorUnavailable" : "form.selectDoctor")}
                </span>
                <ChevronDown className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
              </Combobox.Trigger>
              <Combobox.Portal>
                <Combobox.Positioner sideOffset={4} className="z-60 w-(--anchor-width)">
                  <Combobox.Popup className="rounded-lg border border-slate-200 bg-white p-1 shadow-md">
                    <Combobox.Input
                      aria-label={t("form.searchDoctor")}
                      placeholder={t("form.searchDoctor")}
                      className="w-full rounded-md border border-input px-2 py-1.5 text-sm outline-none focus-visible:border-primary"
                    />
                    <Combobox.Empty className="px-2 py-2 text-sm text-slate-500 empty:hidden">{t("references.doctorsEmpty")}</Combobox.Empty>
                    <Combobox.List aria-label={t("fields.doctor")} className="max-h-48 overflow-y-auto overscroll-contain">
                      {(doctor: Doctor) => <Combobox.Item key={doctor.id} value={doctor} className="flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm data-highlighted:bg-accent">
                        {doctor.fullName}
                        <Combobox.ItemIndicator><Check className="size-4" aria-hidden="true" /></Combobox.ItemIndicator>
                      </Combobox.Item>}
                    </Combobox.List>
                  </Combobox.Popup>
                </Combobox.Positioner>
              </Combobox.Portal>
            </Combobox.Root>
            {!doctors && doctorsQuery.isPending && <p role="status" className="mt-1 text-xs text-slate-500">{t("references.doctorsLoading")}</p>}
            {!doctors && doctorsQuery.isError && <div className="mt-1 space-y-2 text-xs text-destructive">
              <p role="alert">{t("references.doctorsError")}</p>
              <Button type="button" variant="outline" size="sm" disabled={doctorsQuery.isFetching} onClick={() => void doctorsQuery.refetch()}>{t("actions.retry")}</Button>
            </div>}
            {doctors?.length === 0 && <p role="status" className="mt-1 text-xs text-slate-500">{t("references.doctorsEmpty")}</p>}
          </>
          : field === "status" ? <select {...shared}>{appointmentStatuses.map((status) => <option key={status} value={status}>{t(`statuses.${status}`)}</option>)}</select>
          : field === "notes" ? <textarea {...shared} rows={3} />
          : <input {...shared} type={field === "startTime" || field === "endTime" ? "datetime-local" : "text"} step={field === "startTime" || field === "endTime" ? "0.001" : undefined} />}
        {errors[field] && <p id={`${fieldId}-error`} className="mt-1 text-xs text-destructive">{t(errors[field])}</p>}
      </div>;
    })}</div>
    <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="outline" size="lg" onClick={onCancel}>{t("actions.cancel")}</Button><Button type="submit" size="lg" disabled={patientsLoading || !!patientsError || !patients.length || doctorsUnavailable}>{t(saving ? "actions.saving" : initialValues ? "actions.saveChanges" : "actions.save")}</Button></div>
    </fieldset>
  </form>;
}
