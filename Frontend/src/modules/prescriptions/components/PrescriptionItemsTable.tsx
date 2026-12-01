import { Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { itemFields } from "../prescriptionUtils";
import type { PrescriptionItem } from "../sdk/prescriptionItemsTypes";

export default function PrescriptionItemsTable({ items, onEdit, onDelete }: {
  items: PrescriptionItem[]; onEdit?: (id: number) => void; onDelete?: (id: number) => void;
}) {
  const { t } = useTranslation("prescriptions");
  if (!items.length) return <p className="px-5 py-8 text-center text-sm text-slate-500">{t("details.noItems")}</p>;
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("details.items")}>
    <table className="w-full min-w-[44rem] text-left text-sm">
      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>
        {[...itemFields.map(({ key }) => key), "instructions", "actions"].map((field) => <th key={field} scope="col" className="px-5 py-3 font-medium">{t("fields." + field)}</th>)}
      </tr></thead>
      <tbody className="divide-y divide-slate-100">
        {items.map((item) => <tr key={item.prescriptionItemId} className="hover:bg-slate-50/70">
          <th scope="row" className="px-5 py-4 font-medium wrap-anywhere">{item.medicationName}</th>
          {(["dose", "frequency", "duration", "instructions"] as const).map((field) => <td key={field} className="max-w-64 px-5 py-4 wrap-anywhere whitespace-pre-wrap">{item[field] || t("notProvided")}</td>)}
          <td className="px-5 py-4"><div className="flex items-center gap-1">
            {onEdit && <Button variant="ghost" size="icon-lg" aria-label={t("actions.editItemFor", { id: item.prescriptionItemId })} onClick={() => onEdit(item.prescriptionItemId)}><Pencil aria-hidden="true" /></Button>}
            {onDelete && <Button variant="ghost" size="icon-lg" aria-label={t("actions.deleteItemFor", { id: item.prescriptionItemId })} onClick={() => onDelete(item.prescriptionItemId)}><Trash2 aria-hidden="true" /></Button>}
          </div></td>
        </tr>)}
      </tbody>
    </table>
  </div>;
}
