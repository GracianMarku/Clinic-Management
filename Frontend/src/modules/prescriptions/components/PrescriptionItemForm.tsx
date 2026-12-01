import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useTranslation } from "react-i18next";
import { usePrescriptions } from "../hooks/usePrescriptions";
import PrescriptionPopup from "../popups/PrescriptionPopup";
import { itemFields } from "../prescriptionUtils";
import type { CreatePrescriptionItemDto, PrescriptionItem } from "../sdk/prescriptionItemsTypes";

const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function PrescriptionItemForm({ id, initial, onClose, onSave }: {
  id: number; initial?: PrescriptionItem; onClose: () => void; onSave: (dto: CreatePrescriptionItemDto) => Promise<void>;
}) {
  const can = usePermissions();
  const { t } = useTranslation("prescriptions");
  const { prescriptions } = usePrescriptions();
  return <PrescriptionPopup title={t(initial ? "actions.editItem" : "actions.addItem")} description={t("form.itemDescription", { id })} onClose={onClose}
    submit={async (fields) => {
      const value = (name: string) => String(fields.get(name) ?? "").trim();
      await onSave({ prescriptionId: initial && can("clinical.manageAny") ? Number(fields.get("prescriptionId")) : id, medicationName: value("medicationName"), dose: value("dose"), frequency: value("frequency"), duration: value("duration"), instructions: value("instructions") || null });
    }}>
    {initial && can("clinical.manageAny") && <label className="block text-sm font-medium">{t("fields.prescription")}
      <select name="prescriptionId" className={control} defaultValue={id} required>
        <option value={id}>{t("prescriptionId", { id })}</option>
        {prescriptions.data?.filter((record) => record.prescriptionId !== id).map((record) =>
          <option key={record.prescriptionId} value={record.prescriptionId}>{t("prescriptionId", { id: record.prescriptionId })}</option>)}
      </select>
    </label>}
    <div className="grid gap-4 sm:grid-cols-2">
      {itemFields.map(({ key, max }) => <label key={key} className="block text-sm font-medium">{t("fields." + key)}
        <input name={key} className={control} maxLength={max} defaultValue={initial?.[key] ?? ""} required pattern=".*\S.*" />
      </label>)}
    </div>
    <label className="block text-sm font-medium">{t("fields.instructions")}
      <textarea name="instructions" className={control} rows={4} defaultValue={initial?.instructions ?? ""} />
    </label>
  </PrescriptionPopup>;
}
