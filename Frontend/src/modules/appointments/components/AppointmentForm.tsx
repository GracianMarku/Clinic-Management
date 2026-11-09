import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { mockDoctors, mockPatients } from "../data/mockAppointments";
import { validateAppointment, type AppointmentErrors } from "../appointmentUtils";
import { appointmentStatuses, type AppointmentValues } from "../types";

interface Props {
  initialValues?: AppointmentValues;
  onSave: (values: AppointmentValues) => void;
  onCancel: () => void;
}
const blank: AppointmentValues = { patientId: 0, doctorId: "", startTime: "", endTime: "", status: 1, reason: "", notes: "" };

export default function AppointmentForm({ initialValues, onSave, onCancel }: Props) {
  const { t } = useTranslation("appointments");
  const id = useId();
  const [values, setValues] = useState<AppointmentValues>(() => ({ ...(initialValues ?? blank) }));
  const [errors, setErrors] = useState<AppointmentErrors>({});
  const fields = ["patientId", "doctorId", "startTime", "endTime", "status", "reason", "notes"] as const;
  const required = ["patientId", "doctorId", "startTime", "endTime", "status"];

  function update(field: keyof AppointmentValues, value: string) {
    setValues((current) => ({ ...current, [field]: field === "patientId" || field === "status" ? Number(value) : value }));
    setErrors({});
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateAppointment(values);
    setErrors(nextErrors);
    const first = Object.keys(nextErrors)[0];
    if (first) { document.getElementById(`${id}-${first}`)?.focus(); return; }
    onSave({ ...values, reason: values.reason.trim(), notes: values.notes.trim() });
  }
  return <form onSubmit={submit} noValidate className="space-y-5">
    <p className="text-xs text-slate-500">{t("form.requiredHint")}</p>
    {Object.values(errors).some(Boolean) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t("validation.summary")}</p>}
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
        {field === "patientId" ? <select {...shared}><option value={0}>{t("form.selectPatient")}</option>{mockPatients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          : field === "doctorId" ? <select {...shared}><option value="">{t("form.selectDoctor")}</option>{mockDoctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
          : field === "status" ? <select {...shared}>{appointmentStatuses.map((status) => <option key={status} value={status}>{t(`statuses.${status}`)}</option>)}</select>
          : field === "notes" ? <textarea {...shared} rows={3} />
          : <input {...shared} type={field === "startTime" || field === "endTime" ? "datetime-local" : "text"} />}
        {errors[field] && <p id={`${fieldId}-error`} className="mt-1 text-xs text-destructive">{t(errors[field])}</p>}
      </div>;
    })}</div>
    <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="outline" size="lg" onClick={onCancel}>{t("actions.cancel")}</Button><Button type="submit" size="lg">{t(initialValues ? "actions.saveChanges" : "actions.save")}</Button></div>
  </form>;
}
