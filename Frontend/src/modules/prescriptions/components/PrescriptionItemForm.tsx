import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useTranslation } from "react-i18next";
import { usePrescriptions } from "../hooks/usePrescriptions";
import PrescriptionPopup from "../popups/PrescriptionPopup";
import { readMedication } from "../prescriptionUtils";
import type { CreatePrescriptionItemDto, PrescriptionItem } from "../sdk/prescriptionItemsTypes";
import MedicationFields from "./MedicationFields";

const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function PrescriptionItemForm({ id, initial, onClose, onSave }: {
  id: number; initial?: PrescriptionItem; onClose: () => void; onSave: (dto: CreatePrescriptionItemDto) => Promise<void>;
}) {
  const can = usePermissions();
  const { t } = useTranslation("prescriptions");
  const { prescriptions, visits } = usePrescriptions();
  const source = prescriptions.data?.find((record) => record.prescriptionId === id);
  const patientId = source && visits.data?.get(source.visitId)?.patientId;
  return <PrescriptionPopup title={t(initial ? "actions.editItem" : "actions.addItem")} description={t("form.itemDescription", { id })} onClose={onClose}
    submit={async (fields) => {
      await onSave({ ...readMedication(fields), prescriptionId: initial && can("clinical.manageAny") ? Number(fields.get("prescriptionId")) : id });
    }}>
    {initial && can("clinical.manageAny") && <label className="block text-sm font-medium">{t("fields.prescription")}
      <select name="prescriptionId" className={control} defaultValue={id} required>
        <option value={id}>{t("prescriptionId", { id })}</option>
        {prescriptions.data?.filter((record) => record.prescriptionId !== id && patientId !== undefined && visits.data?.get(record.visitId)?.patientId === patientId).map((record) =>
          <option key={record.prescriptionId} value={record.prescriptionId}>{t("prescriptionId", { id: record.prescriptionId })}</option>)}
      </select>
    </label>}
    <MedicationFields initial={initial} />
  </PrescriptionPopup>;
}
