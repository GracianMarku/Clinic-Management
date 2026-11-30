import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import PrescriptionFeedback from "../components/PrescriptionFeedback";
import PrescriptionItemForm from "../components/PrescriptionItemForm";
import { usePrescriptionResource, usePrescriptions } from "../hooks/usePrescriptions";
import { getPrescriptionItem } from "../sdk/prescriptionItemsApi";
import PrescriptionPopup from "./PrescriptionPopup";

export default function EditPrescriptionItemPopup({ id, itemId, onClose, onSaved }: { id: number; itemId: number; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation("prescriptions");
  const { updatePrescriptionItem } = usePrescriptions();
  const load = useCallback((signal: AbortSignal) => getPrescriptionItem(itemId, signal), [itemId]);
  const item = usePrescriptionResource(load);
  if (!item.data || item.data.prescriptionId !== id) return <PrescriptionPopup title={t("actions.editItem")} description={t("form.itemDescription", { id })} onClose={onClose}>
    <PrescriptionFeedback {...item} error={item.data ? "errors.notFound" : item.error} />
  </PrescriptionPopup>;
  return <PrescriptionItemForm id={id} initial={item.data} onClose={onClose} onSave={async (dto) => {
    await updatePrescriptionItem(itemId, dto);
    onSaved();
  }} />;
}
