import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { localDateString, validatePatient, type PatientFormErrors } from "../patientUtils";
import { Gender } from "../sdk/patientsTypes";
import { patientErrorKey } from "../sdk/patientsApi";
import type { PatientFormValues } from "../types";

interface Props {
  mode: "create" | "edit";
  initialValues?: PatientFormValues;
  onSave: (values: PatientFormValues) => Promise<void>;
  onSavingChange: (saving: boolean) => void;
  onCancel: () => void;
}
const blankPatient: PatientFormValues = { firstName: "", lastName: "", dateOfBirth: "", gender: "", phone: "", address: "", notes: "" };

export default function PatientForm({ mode, initialValues, onSave, onCancel, onSavingChange }: Props) {
  const can = usePermissions();
  const { t, i18n } = useTranslation("patients");
  const id = useId();
  const [values, setValues] = useState<PatientFormValues>(() => initialValues ? { ...initialValues } : { ...blankPatient });
  const [errors, setErrors] = useState<PatientFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const submitting = useRef(false);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  function update(field: keyof PatientFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setRequestError(null);
    const nextErrors = validatePatient(values, mode);
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      document.getElementById(`${id}-${firstError}`)?.focus();
      return;
    }
    submitting.current = true;
    setSaving(true);
    onSavingChange(true);
    try {
      await onSave({
      ...values,
      firstName: values.firstName.trim(), lastName: values.lastName.trim(),
      phone: values.phone.trim(), address: values.address.trim(), notes: values.notes.trim(),
      });
    } catch (error: unknown) {
      setRequestError(patientErrorKey(error));
    } finally {
      submitting.current = false;
      setSaving(false);
      onSavingChange(false);
    }
  }

  const inputClass = "mt-2 min-h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-destructive";
  const fields = ["firstName", "lastName", "dateOfBirth", "gender", "phone", "registrationDate", "address", "notes"] as const;
  const required = ["firstName", "lastName", "dateOfBirth", "gender"];

  return (
    <form onSubmit={submit} noValidate aria-busy={saving} className="space-y-5">
      <p className="text-xs leading-5 text-slate-500">{t("form.requiredHint")}</p>
      {Object.values(errors).some(Boolean) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t("validation.summary")}</p>}
      {requestError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(requestError)}</p>}
      <fieldset disabled={saving} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.filter((field) => field !== "notes" || can("patients.notes.write")).map((field) => {
          const fieldId = `${id}-${field}`;
          if (field === "registrationDate") {
            return mode === "create" ? (
              <div key={field}>
                <label htmlFor={fieldId} className="text-sm font-medium text-slate-700">{t("fields.registrationDate")}</label>
                <input id={fieldId} type="text" readOnly
                  value={new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "medium" }).format()}
                  className={`${inputClass} read-only:bg-slate-50`} />
              </div>
            ) : null;
          }
          const shared = {
            id: fieldId, name: field, value: values[field], required: required.includes(field),
            "aria-invalid": !!errors[field], "aria-describedby": errors[field] ? `${fieldId}-error` : undefined,
            className: inputClass,
          };
          return (
            <div key={field} className={field === "notes" || field === "address" ? "sm:col-span-2" : ""}>
              <label htmlFor={fieldId} className="text-sm font-medium text-slate-700">{t(`fields.${field}`)}{required.includes(field) && <span className="ml-1 text-destructive" aria-hidden="true">*</span>}</label>
              {field === "gender" ? (
                <select {...shared} onChange={(e) => update(field, e.target.value)}>
                  <option value="">{t("form.selectGender")}</option>
                  <option value={Gender.Female}>{t("gender.female")}</option>
                  <option value={Gender.Male}>{t("gender.male")}</option>
                </select>
              ) : field === "notes" ? (
                <textarea {...shared} rows={3} maxLength={mode === "create" ? 500 : undefined} onChange={(e) => update(field, e.target.value)} />
              ) : (
                <input {...shared}
                  type={field === "dateOfBirth" ? "date" : field === "phone" ? "tel" : "text"}
                  max={field === "dateOfBirth" ? localDateString(yesterday) : undefined}
                  maxLength={field === "firstName" || field === "lastName" ? 100 : field === "phone" ? (mode === "create" ? 30 : 20) : field === "address" && mode === "edit" ? 300 : undefined}
                  autoComplete={field === "firstName" ? "given-name" : field === "lastName" ? "family-name" : field === "phone" ? "tel" : field === "address" ? "street-address" : "bday"}
                  onChange={(e) => update(field, e.target.value)}
                />
              )}
              {errors[field] && <p id={`${fieldId}-error`} className="mt-1 text-xs text-destructive">{t(errors[field].key, { max: errors[field].max })}</p>}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>{t("actions.cancel")}</Button>
        <Button type="submit" size="lg">{t(saving ? "actions.saving" : mode === "create" ? "actions.save" : "actions.saveChanges")}</Button>
      </div>
      </fieldset>
    </form>
  );
}
