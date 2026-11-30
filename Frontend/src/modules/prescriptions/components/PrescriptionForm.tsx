import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatVisitDate } from "../../visits/visitUtils";
import { usePrescriptions } from "../hooks/usePrescriptions";
import PrescriptionPopup from "../popups/PrescriptionPopup";
import { utcDay } from "../prescriptionUtils";
import type { CreatePrescriptionDto, Prescription } from "../sdk/prescriptionsTypes";
import PrescriptionFeedback from "./PrescriptionFeedback";

const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export default function PrescriptionForm({ initial, onClose, onSave }: {
  initial?: Prescription; onClose: () => void; onSave: (dto: CreatePrescriptionDto) => Promise<void>;
}) {
  const { t, i18n } = useTranslation("prescriptions");
  const { visits, patients } = usePrescriptions();
  const [selected, setSelected] = useState(initial?.visitId ?? 0);
  return <PrescriptionPopup title={t(initial ? "actions.edit" : "actions.add")} description={t("form.description")} onClose={onClose}
    disabled={visits.loading || !visits.data?.size} submit={async (fields) => {
      const visitId = Number(fields.get("visitId"));
      if (!visits.data?.has(visitId)) throw new Error("Invalid visit");
      const day = String(fields.get("date"));
      await onSave({ visitId, date: initial && day === initial.date.slice(0, 10) ? initial.date : day + "T00:00:00Z", notes: String(fields.get("notes") ?? "").trim() || null });
    }}>
    <PrescriptionFeedback {...visits} />
    {!visits.loading && !visits.error && !visits.data?.size && <p className="text-sm text-slate-500">{t("form.noVisits")}</p>}
    <label className="block text-sm font-medium">{t("fields.visit")}
      <select className={control} name="visitId" value={visits.data?.has(selected) ? selected : ""} onChange={(event) => setSelected(Number(event.target.value))} required>
        <option value="">{t("form.selectVisit")}</option>
        {[...(visits.data?.values() ?? [])].sort((first, second) => second.visitDate.localeCompare(first.visitDate)).map((visit) =>
          <option key={visit.visitId} value={visit.visitId}>{t("visitId", { id: visit.visitId })} · {patients.data?.get(visit.patientId) ?? t("patientId", { id: visit.patientId })} · {formatVisitDate(visit.visitDate, i18n.language, t("unavailable"))}</option>)}
      </select>
    </label>
    <label className="block text-sm font-medium">{t("fields.date")}
      <input className={control} name="date" type="date" min="0001-01-01" max={utcDay()} defaultValue={initial?.date.slice(0, 10) ?? utcDay()} required />
    </label>
    <label className="block text-sm font-medium">{t("fields.notes")}
      <textarea className={control} name="notes" rows={4} defaultValue={initial?.notes ?? ""} />
    </label>
  </PrescriptionPopup>;
}
