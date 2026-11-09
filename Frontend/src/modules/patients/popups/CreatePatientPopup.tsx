import { useTranslation } from "react-i18next";
import PatientForm from "../components/PatientForm";
import { usePatients } from "../hooks/usePatients";
import PatientPopupFrame from "./PatientPopupFrame";

export default function CreatePatientPopup({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation("patients");
  const { createPatient } = usePatients();
  return (
    <PatientPopupFrame open={open} onOpenChange={onOpenChange} title={t("create.title")}>
      <PatientForm mode="create" onCancel={() => onOpenChange(false)} onSave={(values) => { createPatient(values); onOpenChange(false); }} />
    </PatientPopupFrame>
  );
}
