import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePatientAllergies } from "../hooks/usePatientAllergies";
import DeletePatientAllergyPopup from "../popups/DeletePatientAllergyPopup";
import PatientAllergyPopup from "../popups/PatientAllergyPopup";
import { patientAllergyErrorKey } from "../sdk/patientAllergiesApi";
import type { PatientAllergy } from "../sdk/patientAllergiesTypes";
import PatientAllergySeverity from "./PatientAllergySeverity";

export default function PatientAllergies({ patientId }: { patientId: number }) {
  const can = usePermissions();
  const { t } = useTranslation("patients");
  const allergies = usePatientAllergies(patientId);
  const [form, setForm] = useState<{ id?: number } | null>(null);
  const [deleting, setDeleting] = useState<PatientAllergy | null>(null);

  return (
    <section aria-labelledby="patient-allergies-heading" className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <h2 id="patient-allergies-heading" className="text-base font-semibold text-slate-900">{t("details.allergies")}</h2>
        {can("allergies.create") && <Button size="lg" onClick={() => setForm({})}><Plus aria-hidden="true" />{t("allergies.add")}</Button>}
      </div>
      {allergies.isPending ? <p role="status" className="p-5 text-sm text-slate-500">{t("allergies.loading")}</p>
        : allergies.isError ? (
          <div className="space-y-3 p-5">
            <p role="alert" className="text-sm text-destructive">{t(patientAllergyErrorKey(allergies.error))}</p>
            <Button variant="outline" disabled={allergies.isFetching} onClick={() => void allergies.refetch()}>{t("actions.retry")}</Button>
          </div>
        ) : allergies.data.length === 0 ? (
          <p role="status" className="p-5 text-sm text-slate-500">{t("allergies.empty")}</p>
        ) : (
          <div role="region" aria-labelledby="patient-allergies-heading" tabIndex={0}
            className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
            <table className="w-full min-w-168 text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                <tr>
                  {["allergies.fields.allergen", "allergies.fields.reaction", "allergies.fields.severity", "fields.notes", "fields.actions"].map((label) => (
                    <th key={label} scope="col" className="px-5 py-3 font-medium">{t(label)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allergies.data.map((allergy) => (
                    <tr key={allergy.patientAllergyId} className="hover:bg-slate-50/70">
                      <th scope="row" className="px-5 py-4 font-medium text-slate-800 wrap-anywhere">{allergy.allergen}</th>
                      <td className="px-5 py-4 text-slate-600 wrap-anywhere">{allergy.reaction?.trim() || t("notProvided")}</td>
                      <td className="px-5 py-4"><PatientAllergySeverity value={allergy.severity} /></td>
                      <td className="px-5 py-4 whitespace-pre-wrap text-slate-600 wrap-anywhere">{allergy.notes?.trim() || t("notProvided")}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          {can("allergies.update") && <Button variant="ghost" size="icon-lg" onClick={() => setForm({ id: allergy.patientAllergyId })}
                            aria-label={t("actions.editFor", { name: allergy.allergen })} title={t("allergies.edit")}><Pencil aria-hidden="true" /></Button>}
                          {can("allergies.delete") && <Button variant="ghost" size="icon-lg" onClick={() => setDeleting(allergy)}
                            aria-label={t("actions.deleteFor", { name: allergy.allergen })} title={t("allergies.delete")}><Trash2 aria-hidden="true" /></Button>}
                        </div>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      {form && <PatientAllergyPopup patientId={patientId} allergyId={form.id} onClose={() => setForm(null)} />}
      {deleting && <DeletePatientAllergyPopup allergy={deleting} onClose={() => setDeleting(null)} />}
    </section>
  );
}
