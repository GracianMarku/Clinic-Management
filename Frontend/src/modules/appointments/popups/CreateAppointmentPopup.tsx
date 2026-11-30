import { useState } from "react";
import { useTranslation } from "react-i18next";
import AppointmentForm from "../components/AppointmentForm";
import { useAppointments } from "../hooks/useAppointments";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function CreateAppointmentPopup({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation("appointments");
  const { createAppointment } = useAppointments();
  const [saving, setSaving] = useState(false);
  return <AppointmentPopupFrame open onClose={onClose} busy={saving} title={t("create.title")}>
    <AppointmentForm onSavingChange={setSaving} onCancel={onClose} onSave={async (dto) => {
      await createAppointment(dto);
      onClose();
    }} />
  </AppointmentPopupFrame>;
}
