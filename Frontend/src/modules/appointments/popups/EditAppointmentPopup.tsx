import { useState } from "react";
import { useTranslation } from "react-i18next";
import AppointmentForm from "../components/AppointmentForm";
import { useAppointments } from "../hooks/useAppointments";
import type { Appointment } from "../sdk/appointmentsTypes";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function EditAppointmentPopup({ appointment, onClose }: { appointment: Appointment; onClose: () => void }) {
  const { t } = useTranslation("appointments");
  const { updateAppointment } = useAppointments();
  const [saving, setSaving] = useState(false);
  return <AppointmentPopupFrame open onClose={onClose} busy={saving} title={t("edit.title")}>
    <AppointmentForm key={appointment.appointmentId} initialValues={appointment}
      onSavingChange={setSaving} onCancel={onClose} onSave={async (dto) => {
        await updateAppointment(appointment.appointmentId, dto);
        onClose();
      }} />
  </AppointmentPopupFrame>;
}
