import { useState } from "react";
import { useTranslation } from "react-i18next";
import PatientForm from "../components/PatientForm";
import { usePatients } from "../hooks/usePatients";
import PatientPopupFrame from "./PatientPopupFrame";

export default function CreatePatientPopup({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation("patients");
  const { createPatient } = usePatients();
  const [saving, setSaving] = useState(false);
  return (
    <PatientPopupFrame open={open} onOpenChange={(value) => { if (!saving) onOpenChange(value); }} title={t("create.title")}>
      {open && <PatientForm mode="create" onSavingChange={setSaving} onCancel={() => onOpenChange(false)} onSave={async (values) => {
        if (!values.gender) return;
        await createPatient({ ...values, gender: values.gender });
        onOpenChange(false);
      }} />}
    </PatientPopupFrame>
  );
}
