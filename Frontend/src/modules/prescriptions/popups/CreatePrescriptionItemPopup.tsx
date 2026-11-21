import PrescriptionItemForm from "../components/PrescriptionItemForm";
import { usePrescriptions } from "../hooks/usePrescriptions";

export default function CreatePrescriptionItemPopup({ id, onClose, onSaved }: { id: number; onClose: () => void; onSaved: () => void }) {
  const { createPrescriptionItem } = usePrescriptions();
  return <PrescriptionItemForm id={id} onClose={onClose} onSave={async (dto) => {
    await createPrescriptionItem(dto);
    onSaved();
  }} />;
}
