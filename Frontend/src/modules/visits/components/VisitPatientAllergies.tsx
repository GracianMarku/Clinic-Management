import { useId, useState } from "react";
import { Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import PatientAllergySeverity from "../../patients/components/PatientAllergySeverity";
import { usePatientAllergies } from "../../patients/hooks/usePatientAllergies";
import { allergySeverity } from "../../patients/patientAllergyUtils";
import DeletePatientAllergyPopup from "../../patients/popups/DeletePatientAllergyPopup";
import PatientAllergyPopup from "../../patients/popups/PatientAllergyPopup";
import { patientAllergyErrorKey } from "../../patients/sdk/patientAllergiesApi";
import type { PatientAllergy } from "../../patients/sdk/patientAllergiesTypes";

type AllergyAction = { type: "form"; allergyId?: number } | { type: "delete"; allergy: PatientAllergy };

export default function VisitPatientAllergies({ patientId, disabled }: { patientId: number; disabled: boolean }) {
  const { t } = useTranslation("visits");
  const headingId = useId();
  const [action, setAction] = useState<AllergyAction>();
  const can = usePermissions();
  const canRead = can("allergies.read");
  const allergies = usePatientAllergies(canRead ? patientId : undefined);
  const error = allergies.isError ? patientAllergyErrorKey(allergies.error) : undefined;
  const restricted = !canRead || error === "errors.forbidden" || error === "allergies.errors.notFound";
  const records = allergies.isSuccess ? allergies.data : [];
  const severe = records.some(({ severity }) => allergySeverity(severity) === "Severe");

  return (
    <section aria-labelledby={headingId} className={`min-w-0 rounded-lg border p-3 ${severe ? "border-red-200 bg-red-50/50" : "border-slate-200 bg-slate-50/70"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <ShieldAlert aria-hidden="true" className={`size-4 shrink-0 ${severe ? "text-red-700" : "text-teal-700"}`} />
        <h3 id={headingId} className="flex-1 text-sm font-medium text-slate-800">{t("patientAllergies.title")}</h3>
        {!restricted && can("allergies.create") && (
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => setAction({ type: "form" })}>
            <Plus aria-hidden="true" />{t("patients:allergies.add")}
          </Button>
        )}
      </div>
      {restricted ? <p className="mt-2 text-xs text-slate-600">{t("patientAllergies.restricted")}</p>
        : allergies.isPending ? <p role="status" className="mt-2 text-xs text-slate-600">{t("patients:allergies.loading")}</p>
        : error ? (
          <div className="mt-2 space-y-2">
            <p role="alert" className="text-xs text-destructive">{t("patientAllergies.error")} {t(`patients:${error}`)}</p>
            <Button type="button" variant="outline" size="sm" disabled={allergies.isFetching} onClick={() => void allergies.refetch()}>{t("actions.retry")}</Button>
          </div>
        ) : records.length === 0 ? (
          <p role="status" className="mt-2 text-xs text-slate-500">{t("patientAllergies.empty")}</p>
        ) : (
          <>
            {severe && <p role="alert" className="mt-2 text-xs font-medium text-red-800">{t("patientAllergies.severeWarning")}</p>}
            <ul className="mt-2 divide-y divide-slate-200 border-t border-slate-200">
              {records.map((allergy) => (
                <li key={allergy.patientAllergyId} className="flex flex-wrap items-start justify-between gap-2 py-2 text-xs">
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p className="font-medium text-slate-800">{allergy.allergen}</p>
                    {allergy.reaction?.trim() && <p className="mt-1 text-slate-600">{t("patientAllergies.reaction", { reaction: allergy.reaction })}</p>}
                    {allergy.notes?.trim() && <p className="mt-1 whitespace-pre-wrap text-slate-600">{t("patientAllergies.notes", { notes: allergy.notes })}</p>}
                  </div>
                  <div className="flex items-center gap-1">
                    {allergy.severity?.trim() && <PatientAllergySeverity value={allergy.severity} />}
                    {can("allergies.update") && (
                      <Button type="button" variant="ghost" size="icon-sm" disabled={disabled}
                        onClick={() => setAction({ type: "form", allergyId: allergy.patientAllergyId })}
                        aria-label={t("patients:actions.editFor", { name: allergy.allergen })} title={t("patients:allergies.edit")}>
                        <Pencil aria-hidden="true" />
                      </Button>
                    )}
                    {can("allergies.delete") && (
                      <Button type="button" variant="ghost" size="icon-sm" disabled={disabled}
                        onClick={() => setAction({ type: "delete", allergy })}
                        aria-label={t("patients:actions.deleteFor", { name: allergy.allergen })} title={t("patients:allergies.delete")}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      {action?.type === "form" && <PatientAllergyPopup patientId={patientId} allergyId={action.allergyId} onClose={() => setAction(undefined)} />}
      {action?.type === "delete" && <DeletePatientAllergyPopup allergy={action.allergy} showConfirmation onClose={() => setAction(undefined)} />}
    </section>
  );
}
