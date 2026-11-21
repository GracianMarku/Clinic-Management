import { useTranslation } from "react-i18next";
import { usePrescriptions } from "../hooks/usePrescriptions";
import PrescriptionPopup from "./PrescriptionPopup";

export default function DeletePrescriptionPopup({ id, item, onClose, onDeleted }: {
  id: number; item?: boolean; onClose: () => void; onDeleted?: () => void;
}) {
  const { t } = useTranslation("prescriptions");
  const { deletePrescription, deletePrescriptionItem } = usePrescriptions();
  return <PrescriptionPopup deleting title={t(item ? "actions.deleteItem" : "actions.deletePrescription")}
    description={t(item ? "delete.item" : "delete.prescription", { id })} onClose={onClose}
    submit={async () => { await (item ? deletePrescriptionItem(id) : deletePrescription(id)); }}
    onSuccess={onDeleted} />;
}
