import { useId } from "react";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import PatientAllergySeverity from "../../patients/components/PatientAllergySeverity";
import type { usePatientAllergies } from "../../patients/hooks/usePatientAllergies";
import { patientAllergyErrorKey } from "../../patients/sdk/patientAllergiesApi";

export default function VisitPatientAllergies({ selected, allergies, onAdd }: {
  selected: boolean;
  allergies: ReturnType<typeof usePatientAllergies>;
  onAdd?: () => void;
}) {
  const { t } = useTranslation("visits");
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="min-w-0 self-start rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={headingId} className="text-sm font-medium text-slate-700">{t("patientAllergies.title")}</h3>
        {onAdd && <Button type="button" variant="outline" size="sm" disabled={!selected} onClick={onAdd}>
          <Plus aria-hidden="true" />{t("patients:allergies.add")}
        </Button>}
      </div>
      {!selected ? <p className="mt-2 text-xs text-slate-500">{t("patientAllergies.selectPatient")}</p>
        : allergies.isPending ? <p role="status" className="mt-2 text-xs text-slate-500">{t("patients:allergies.loading")}</p>
        : allergies.isError ? (
          <div className="mt-2 space-y-2">
            <p role="alert" className="text-xs text-destructive">{t(`patients:${patientAllergyErrorKey(allergies.error)}`)}</p>
            <Button type="button" variant="outline" size="sm" disabled={allergies.isFetching} onClick={() => void allergies.refetch()}>{t("actions.retry")}</Button>
          </div>
        ) : allergies.data.length === 0 ? (
          <p role="status" className="mt-2 text-xs text-slate-500">{t("patientAllergies.empty")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-200 border-t border-slate-200">
            {allergies.data.map((allergy) => (
              <li key={allergy.patientAllergyId} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 text-xs">
                <span className="font-medium text-slate-800 wrap-anywhere">{allergy.allergen}</span>
                <PatientAllergySeverity value={allergy.severity} />
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
