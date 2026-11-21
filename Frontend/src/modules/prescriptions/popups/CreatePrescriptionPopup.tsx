import PrescriptionForm from "../components/PrescriptionForm";
import { usePrescriptions } from "../hooks/usePrescriptions";

export default function CreatePrescriptionPopup({ onClose }: { onClose: () => void }) {
  const { createPrescription } = usePrescriptions();
  return <PrescriptionForm onClose={onClose} onSave={async (dto) => { await createPrescription(dto); }} />;
}
