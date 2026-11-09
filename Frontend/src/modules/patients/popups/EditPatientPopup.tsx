import { useTranslation } from "react-i18next";
import PatientForm from "../components/PatientForm";
import { usePatients } from "../hooks/usePatients";
import type { Patient } from "../types";
import PatientPopupFrame from "./PatientPopupFrame";

export default function EditPatientPopup({ patient, onClose }: { patient: Patient | null; onClose: () => void }) {
  const { t } = useTranslation("patients");
  const { updatePatient } = usePatients();
  return (
    <PatientPopupFrame open={!!patient} onOpenChange={(open) => { if (!open) onClose(); }} title={t("edit.title")}>
      {patient && <PatientForm key={patient.id} mode="edit" initialValues={patient} onCancel={onClose} onSave={(values) => { updatePatient(patient.id, values); onClose(); }} />}
    </PatientPopupFrame>
  );
}
