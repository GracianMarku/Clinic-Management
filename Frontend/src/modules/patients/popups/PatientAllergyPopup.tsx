import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import PatientAllergyForm from "../components/PatientAllergyForm";
import { usePatientAllergy, useSavePatientAllergy } from "../hooks/usePatientAllergies";
import { patientAllergyErrorKey } from "../sdk/patientAllergiesApi";
import PatientPopupFrame from "./PatientPopupFrame";

export default function PatientAllergyPopup({ patientId, allergyId, onClose }: {
  patientId: number;
  allergyId?: number;
  onClose: () => void;
}) {
  const { t } = useTranslation("patients");
  const editing = allergyId !== undefined;
  const details = usePatientAllergy(patientId, allergyId);
  const save = useSavePatientAllergy(patientId, allergyId);

  return (
    <PatientPopupFrame open title={t(editing ? "allergies.edit" : "allergies.add")}
      onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}>
      {editing && details.isPending ? <p role="status" className="text-sm text-slate-500">{t("allergies.loading")}</p>
        : editing && details.isError ? (
          <div className="space-y-3">
            <p role="alert" className="text-sm text-destructive">{t(patientAllergyErrorKey(details.error))}</p>
            <Button variant="outline" onClick={() => void details.refetch()}>{t("actions.retry")}</Button>
          </div>
        ) : <>
          {save.isError && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-destructive">{t(patientAllergyErrorKey(save.error))}</p>}
          <PatientAllergyForm allergy={details.data} saving={save.isPending} onCancel={onClose}
            onSave={(values) => save.mutate(values, { onSuccess: onClose })} />
        </>}
    </PatientPopupFrame>
  );
}
