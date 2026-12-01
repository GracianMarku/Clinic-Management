import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { patientName } from "../appointmentUtils";
import { useAppointments } from "../hooks/useAppointments";
import { appointmentErrorKey } from "../sdk/appointmentsApi";
import type { Appointment, AppointmentStatusAction } from "../sdk/appointmentsTypes";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function AppointmentActionPopup({ appointment, onClose, action, onSuccess = onClose }: {
  appointment: Appointment; onClose: () => void; action?: AppointmentStatusAction; onSuccess?: () => void;
}) {
  const { t } = useTranslation("appointments");
  const { changeAppointmentStatus, deleteAppointment, patients } = useAppointments();
  const actionLabel = action ? `transitions.${action}.action` : "actions.delete";
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  async function remove() {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError(null);
    try {
      if (action) await changeAppointmentStatus(appointment.appointmentId, action);
      else await deleteAppointment(appointment.appointmentId);
      onSuccess();
    } catch (err: unknown) {
      setError(appointmentErrorKey(err));
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return <AppointmentPopupFrame open onClose={onClose} busy={saving} title={t(action ? actionLabel : "delete.title")}
    description={t(action ? `transitions.${action}.confirm` : "delete.confirm", { id: appointment.appointmentId, name: patientName(appointment.patientId, patients) })}>
    {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
    <div className="mt-5 flex justify-end gap-2" aria-busy={saving}>
      <Button variant="outline" disabled={saving} onClick={onClose}>{t("actions.cancel")}</Button>
      <Button variant={action === "check-in" ? "default" : "destructive"} disabled={saving} onClick={remove}>
        {t(saving ? action ? "actions.saving" : "actions.deleting" : actionLabel)}
      </Button>
    </div>
  </AppointmentPopupFrame>;
}
