import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useDeletePatientAllergy } from "../hooks/usePatientAllergies";
import { patientAllergyErrorKey } from "../sdk/patientAllergiesApi";
import type { PatientAllergy } from "../sdk/patientAllergiesTypes";
import PatientPopupFrame from "./PatientPopupFrame";

export default function DeletePatientAllergyPopup({ allergy, onClose, showConfirmation = false }: {
  allergy: PatientAllergy;
  onClose: () => void;
  showConfirmation?: boolean;
}) {
  const { t } = useTranslation("patients");
  const remove = useDeletePatientAllergy(allergy.patientId);

  return (
    <PatientPopupFrame open title={t("allergies.delete")} description={t("allergies.confirmDelete", { name: allergy.allergen })}
      showDescription={showConfirmation}
      onOpenChange={(open) => { if (!open && !remove.isPending) onClose(); }}>
      {remove.isError && <p role="alert" className="text-sm text-destructive">{t(patientAllergyErrorKey(remove.error))}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2" aria-busy={remove.isPending}>
        <Button variant="outline" disabled={remove.isPending} onClick={onClose}>{t("actions.cancel")}</Button>
        <Button variant="destructive" disabled={remove.isPending}
          onClick={() => remove.mutate(allergy.patientAllergyId, { onSuccess: onClose })}>
          {t(remove.isPending ? "actions.deleting" : "allergies.delete")}
        </Button>
      </div>
    </PatientPopupFrame>
  );
}
