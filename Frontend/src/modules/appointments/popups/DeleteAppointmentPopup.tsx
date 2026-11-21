import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { patientName } from "../appointmentUtils";
import { useAppointments } from "../hooks/useAppointments";
import { appointmentErrorKey } from "../sdk/appointmentsApi";
import type { Appointment } from "../sdk/appointmentsTypes";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function DeleteAppointmentPopup({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const { t } = useTranslation("appointments");
  const { deleteAppointment, patients } = useAppointments();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError(null);
    try {
      await deleteAppointment(appointment.appointmentId);
      onClose();
    } catch (err: unknown) {
      setError(appointmentErrorKey(err));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return <AppointmentPopupFrame open onClose={onClose} busy={saving} title={t("delete.title")}
    description={t("delete.confirm", { id: appointment.appointmentId, name: patientName(appointment.patientId, patients) })}>
    {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
    <div className="mt-5 flex justify-end gap-2" aria-busy={saving}>
      <Button variant="outline" disabled={saving} onClick={onClose}>{t("actions.cancel")}</Button>
      <Button variant="destructive" disabled={saving} onClick={remove}>{t(saving ? "actions.deleting" : "actions.delete")}</Button>
    </div>
  </AppointmentPopupFrame>;
}
