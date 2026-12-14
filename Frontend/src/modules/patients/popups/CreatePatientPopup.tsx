import { useState } from "react";
import { useTranslation } from "react-i18next";
import PatientForm from "../components/PatientForm";
import { usePatients } from "../hooks/usePatients";
import PatientPopupFrame from "./PatientPopupFrame";
import type { Patient } from "../sdk/patientsTypes";

export default function CreatePatientPopup({ open, onOpenChange, onCreated }: {
  open: boolean; onOpenChange: (open: boolean) => void; onCreated?: (patient: Patient) => void;
}) {
  const { t } = useTranslation("patients");
  const { createPatient } = usePatients();
  const [saving, setSaving] = useState(false);
  return (
    <PatientPopupFrame open={open} onOpenChange={(value) => { if (!saving) onOpenChange(value); }} title={t("create.title")}>
      {open && <PatientForm mode="create" onSavingChange={setSaving} onCancel={() => onOpenChange(false)} onSave={async (values) => {
        if (!values.gender) return;
        const patient = await createPatient({ ...values, gender: values.gender });
        onCreated?.(patient);
        onOpenChange(false);
      }} />}
    </PatientPopupFrame>
  );
}
