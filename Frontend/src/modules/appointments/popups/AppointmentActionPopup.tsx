import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { patientName } from "../appointmentUtils";
import { useAppointments } from "../hooks/useAppointments";
import { appointmentErrorKey } from "../sdk/appointmentsApi";
import type { Appointment, AppointmentStatusAction } from "../sdk/appointmentsTypes";
import AppointmentConfirmationDialog from "./AppointmentConfirmationDialog";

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
  return <AppointmentConfirmationDialog
    title={t(action ? actionLabel : "delete.title")}
    description={t(action ? `transitions.${action}.confirm` : "delete.confirm", { id: appointment.appointmentId, name: patientName(appointment.patientId, patients) })}
    confirmLabel={t(saving ? action ? "actions.saving" : "actions.deleting" : actionLabel)} saving={saving}
    error={error && t(error)} destructive={action !== "check-in"} onClose={onClose} onConfirm={remove}
  />;
}
