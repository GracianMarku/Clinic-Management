import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePatients } from "../hooks/usePatients";
import { patientErrorKey } from "../sdk/patientsApi";
import type { Patient } from "../sdk/patientsTypes";
import PatientPopupFrame from "./PatientPopupFrame";

export default function DeletePatientPopup({ patient, onClose, onDeleted }: {
  patient: Patient; onClose: () => void; onDeleted?: () => void;
}) {
  const { t } = useTranslation("patients");
  const { deletePatient } = usePatients();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError(null);
    try {
      await deletePatient(patient.patientId);
      onClose();
      onDeleted?.();
    } catch (err: unknown) {
      setError(patientErrorKey(err));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return <PatientPopupFrame open onOpenChange={(open) => { if (!open && !saving) onClose(); }} title={t("delete.title")}
    description={t("delete.confirm", { name: `${patient.firstName} ${patient.lastName}` })}>
    {error && <p role="alert" className="mt-4 text-sm text-destructive">{t(error)}</p>}
    <div className="mt-5 flex justify-end gap-2" aria-busy={saving}>
      <Button variant="outline" disabled={saving} onClick={onClose}>{t("actions.cancel")}</Button>
      <Button variant="destructive" disabled={saving} onClick={remove}>{t(saving ? "actions.deleting" : "actions.delete")}</Button>
    </div>
  </PatientPopupFrame>;
}
