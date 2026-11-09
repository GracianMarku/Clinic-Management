import { useTranslation } from "react-i18next";
import AppointmentForm from "../components/AppointmentForm";
import type { AppointmentValues } from "../types";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function CreateAppointmentPopup({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (values: AppointmentValues) => void }) {
  const { t } = useTranslation("appointments");
  return <AppointmentPopupFrame open={open} onClose={onClose} title={t("create.title")}><AppointmentForm onCancel={onClose} onSave={onSave} /></AppointmentPopupFrame>;
}
