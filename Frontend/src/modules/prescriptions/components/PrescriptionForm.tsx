import { useCanManageClinicalRecord } from "@/modules/auth/hooks/usePermissions";
import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { formatVisitDate } from "../../visits/visitUtils";
import { usePrescriptions } from "../hooks/usePrescriptions";
import PrescriptionPopup from "../popups/PrescriptionPopup";
import { readMedication, utcDay, validateMedicationBatch } from "../prescriptionUtils";
import type { CreatePrescriptionDto, Prescription } from "../sdk/prescriptionsTypes";
import PrescriptionFeedback from "./PrescriptionFeedback";
import MedicationFields from "./MedicationFields";

const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function PrescriptionForm({ initial, onClose, onSave }: {
  initial?: Prescription; onClose: () => void; onSave: (dto: CreatePrescriptionDto) => Promise<void>;
}) {
  const canManage = useCanManageClinicalRecord();
  const { t, i18n } = useTranslation("prescriptions");
  const can = usePermissions();
  const { visits, patients } = usePrescriptions();
  const [selected, setSelected] = useState(initial?.visitId ?? 0);
  const [rowIds, setRowIds] = useState<number[]>([]);
  const nextRow = useRef(0);
  const originalPatientId = initial && visits.data?.get(initial.visitId)?.patientId;
  const visitOptions = [...(visits.data?.values() ?? [])].filter((visit) =>
    canManage(initial ? "prescriptions.update" : "prescriptions.create", visit.doctorId) &&
    (!initial || visit.patientId === originalPatientId));
  const fixedVisit = !!initial && !can("clinical.manageAny");

  function addMedication() {
    const id = nextRow.current++;
    setRowIds((rows) => [...rows, id]);
  }

  return <PrescriptionPopup title={t(initial ? "actions.edit" : "actions.add")} description={t("form.description")} onClose={onClose}
    validate={(fields) => validateMedicationBatch(fields, rowIds)}
    disabled={visits.loading || !visitOptions.length || (fixedVisit && !visitOptions.some((visit) => visit.visitId === selected))} submit={async (fields) => {
      const visitId = fixedVisit ? initial.visitId : Number(fields.get("visitId"));
      if (!visitOptions.some((visit) => visit.visitId === visitId)) throw new Error("Invalid visit");
      const day = String(fields.get("date"));
      const items = rowIds.map((id) => readMedication(fields, `medication-${id}-`));
      await onSave({
        visitId, date: initial && day === initial.date.slice(0, 10) ? initial.date : day + "T00:00:00Z",
        notes: String(fields.get("notes") ?? "").trim() || null,
        ...(items.length ? { items } : {}),
      });
    }}>
    <PrescriptionFeedback {...visits} />
    {!visits.loading && !visits.error && !visitOptions.length && <p className="text-sm text-slate-500">{t("form.noVisits")}</p>}
    <label className="block text-sm font-medium">{t("fields.visit")}
      <select className={control} name="visitId" value={visitOptions.some((visit) => visit.visitId === selected) ? selected : ""} disabled={fixedVisit} onChange={(event) => setSelected(Number(event.target.value))} required>
        <option value="">{t("form.selectVisit")}</option>
        {visitOptions.sort((first, second) => second.visitDate.localeCompare(first.visitDate)).map((visit) =>
          <option key={visit.visitId} value={visit.visitId}>{t("visitId", { id: visit.visitId })} · {patients.data?.get(visit.patientId) ?? t("patientId", { id: visit.patientId })} · {formatVisitDate(visit.visitDate, i18n.language, t("unavailable"))}</option>)}
      </select>
    </label>
    <label className="block text-sm font-medium">{t("fields.date")}
      <input className={control} name="date" type="date" min="0001-01-01" max={utcDay()} defaultValue={initial?.date.slice(0, 10) ?? utcDay()} required />
    </label>
    <label className="block text-sm font-medium">{t("fields.notes")}
      <textarea className={control} name="notes" rows={4} defaultValue={initial?.notes ?? ""} />
    </label>
    {!initial && <section className="space-y-3 border-t border-slate-100 pt-4" aria-label={t("details.items")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("details.items")}</h3>
        <Button type="button" variant="outline" onClick={addMedication}><Plus aria-hidden="true" />{t("actions.addMedication")}</Button>
      </div>
      {rowIds.map((id, index) => <fieldset key={id} className="space-y-3 rounded-lg border border-slate-200 p-3">
        <legend className="px-1 text-sm font-medium">{t("form.medicationNumber", { number: index + 1 })}</legend>
        <MedicationFields prefix={`medication-${id}-`} />
        <Button type="button" variant="outline" onClick={() => setRowIds((rows) => rows.filter((rowId) => rowId !== id))}>
          {t("actions.removeMedication", { number: index + 1 })}
        </Button>
      </fieldset>)}
    </section>}
  </PrescriptionPopup>;
}
