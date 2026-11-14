import { useState } from "react";
import { useTranslation } from "react-i18next";
import PatientForm from "../components/PatientForm";
import { usePatients } from "../hooks/usePatients";
import type { Patient } from "../sdk/patientsTypes";
import PatientPopupFrame from "./PatientPopupFrame";

interface Props {
  patient: Patient | null;
  onClose: () => void;
  onUpdated?: (patient: Patient) => void;
}

export default function EditPatientPopup({ patient, onClose, onUpdated }: Props) {
  const { t } = useTranslation("patients");
  const { updatePatient } = usePatients();
  const [saving, setSaving] = useState(false);
  return (
    <PatientPopupFrame open={!!patient} onOpenChange={(open) => { if (!open && !saving) onClose(); }} title={t("edit.title")}>
      {patient && <PatientForm key={patient.patientId} mode="edit" onSavingChange={setSaving}
        initialValues={{
          firstName: patient.firstName, lastName: patient.lastName,
          dateOfBirth: patient.dateOfBirth.slice(0, 10), gender: patient.gender,
          phone: patient.phone, address: patient.address ?? "", notes: patient.notes ?? "",
        }}
        onCancel={onClose} onSave={async (values) => {
          if (!values.gender) return;
          const updated = await updatePatient(patient.patientId, { ...values, gender: values.gender });
          onUpdated?.(updated);
          onClose();
        }} />}
    </PatientPopupFrame>
  );
}
