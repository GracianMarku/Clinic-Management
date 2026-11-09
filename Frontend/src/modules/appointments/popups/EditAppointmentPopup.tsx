import { useTranslation } from "react-i18next";
import AppointmentForm from "../components/AppointmentForm";
import type { Appointment, AppointmentValues } from "../types";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function EditAppointmentPopup({ appointment, onClose, onSave }: { appointment: Appointment | null; onClose: () => void; onSave: (id: string, values: AppointmentValues) => void }) {
  const { t } = useTranslation("appointments");
  return <AppointmentPopupFrame open={!!appointment} onClose={onClose} title={t("edit.title")}>{appointment && <AppointmentForm key={appointment.id} initialValues={appointment} onCancel={onClose} onSave={(values) => onSave(appointment.id, values)} />}</AppointmentPopupFrame>;
}
