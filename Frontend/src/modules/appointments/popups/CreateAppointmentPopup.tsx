import { useState } from "react";
import { useTranslation } from "react-i18next";
import AppointmentForm from "../components/AppointmentForm";
import { useAppointments } from "../hooks/useAppointments";
import type { AppointmentSlotPrefill } from "../types";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function CreateAppointmentPopup({ onClose, slot }: { onClose: () => void; slot?: AppointmentSlotPrefill }) {
  const { t } = useTranslation("appointments");
  const { createAppointment } = useAppointments();
  const [saving, setSaving] = useState(false);
  return <AppointmentPopupFrame open onClose={onClose} busy={saving} title={t("create.title")}>
    <AppointmentForm slot={slot} onSavingChange={setSaving} onCancel={onClose} onSave={async (dto) => {
      await createAppointment(dto);
      onClose();
    }} />
  </AppointmentPopupFrame>;
}
