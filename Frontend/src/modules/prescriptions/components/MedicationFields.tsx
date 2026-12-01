import { useTranslation } from "react-i18next";
import { itemFields } from "../prescriptionUtils";
import type { PrescriptionMedicationInput } from "../sdk/prescriptionItemsTypes";

const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function MedicationFields({ initial, prefix = "" }: {
  initial?: PrescriptionMedicationInput; prefix?: string;
}) {
  const { t } = useTranslation("prescriptions");
  return <>
    <div className="grid gap-4 sm:grid-cols-2">
      {itemFields.map(({ key, max }) => <label key={key} className="block text-sm font-medium">{t("fields." + key)}
        <input name={prefix + key} className={control} maxLength={max} defaultValue={initial?.[key] ?? ""} required pattern=".*\S.*" />
      </label>)}
    </div>
    <label className="block text-sm font-medium">{t("fields.instructions")}
      <textarea name={prefix + "instructions"} className={control} rows={3} defaultValue={initial?.instructions ?? ""} />
    </label>
  </>;
}
