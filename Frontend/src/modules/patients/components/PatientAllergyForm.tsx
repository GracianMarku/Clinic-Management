import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { allergySeverities, allergySeverity } from "../patientAllergyUtils";
import type { PatientAllergy, PatientAllergyDto } from "../sdk/patientAllergiesTypes";

export default function PatientAllergyForm({ allergy, saving, onSave, onCancel }: {
  allergy?: PatientAllergy;
  saving: boolean;
  onSave: (values: Omit<PatientAllergyDto, "patientId">) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation("patients");
  const id = useId();
  const allergenInput = useRef<HTMLInputElement>(null);
  const [allergenMissing, setAllergenMissing] = useState(false);
  const initialSeverity = allergy?.severity?.trim() ? allergy.severity : "";
  const initialLevel = allergySeverity(initialSeverity);
  const inputClass = "mt-2 min-h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-destructive";
  const labelClass = "text-sm font-medium text-slate-700";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const allergen = String(fields.get("allergen") ?? "").trim();
    if (!allergen) {
      setAllergenMissing(true);
      allergenInput.current?.focus();
      return;
    }
    onSave({
      allergen,
      reaction: String(fields.get("reaction") ?? "").trim(),
      severity: String(fields.get("severity") ?? ""),
      notes: String(fields.get("notes") ?? "").trim(),
    });
  }

  return (
    <form noValidate onSubmit={submit} aria-busy={saving} className="space-y-5">
      <fieldset disabled={saving} className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-allergen`} className={labelClass}>
            {t("allergies.fields.allergen")}<span aria-hidden="true" className="ml-1 text-destructive">*</span>
          </label>
          <input id={`${id}-allergen`} ref={allergenInput} name="allergen" required maxLength={100}
            defaultValue={allergy?.allergen} onChange={() => setAllergenMissing(false)}
            aria-invalid={allergenMissing} aria-describedby={allergenMissing ? `${id}-allergen-error` : undefined} className={inputClass} />
          {allergenMissing && <p id={`${id}-allergen-error`} className="mt-1 text-xs text-destructive" role="alert">{t("validation.required")}</p>}
        </div>
        <div>
          <label htmlFor={`${id}-reaction`} className={labelClass}>{t("allergies.fields.reaction")}</label>
          <input id={`${id}-reaction`} name="reaction" maxLength={200} defaultValue={allergy?.reaction ?? ""} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${id}-severity`} className={labelClass}>{t("allergies.fields.severity")}</label>
          <select id={`${id}-severity`} name="severity" defaultValue={initialSeverity} className={inputClass}>
            <option value="">{t("notProvided")}</option>
            {initialSeverity && !initialLevel && <option value={initialSeverity}>{initialSeverity}</option>}
            {allergySeverities.map((level) => (
              <option key={level} value={level === initialLevel ? initialSeverity : level}>{t(`allergies.severity.${level}`)}</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor={`${id}-notes`} className={labelClass}>{t("fields.notes")}</label>
          <textarea id={`${id}-notes`} name="notes" rows={3} defaultValue={allergy?.notes ?? ""} className={inputClass} />
        </div>
      </fieldset>
      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="outline" size="lg" disabled={saving} onClick={onCancel}>{t("actions.cancel")}</Button>
        <Button type="submit" size="lg" disabled={saving}>{t(saving ? "actions.saving" : allergy ? "actions.saveChanges" : "actions.save")}</Button>
      </div>
    </form>
  );
}
