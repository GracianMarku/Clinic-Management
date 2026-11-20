import PrescriptionForm from "../components/PrescriptionForm";
import { usePrescriptions } from "../hooks/usePrescriptions";
import type { Prescription } from "../sdk/prescriptionsTypes";

export default function EditPrescriptionPopup({ record, onClose, onSaved }: { record: Prescription; onClose: () => void; onSaved?: () => void }) {
  const { updatePrescription } = usePrescriptions();
  return <PrescriptionForm initial={record} onClose={onClose} onSave={async (dto) => {
    await updatePrescription(record.prescriptionId, dto);
    onSaved?.();
  }} />;
}
