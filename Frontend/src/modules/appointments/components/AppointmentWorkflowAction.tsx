import { ClipboardList, ClipboardPlus, UserCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useCanManageClinicalRecord, usePermissions } from "@/modules/auth/hooks/usePermissions";
import { isAppointmentReadyForVisit } from "../appointmentUtils";
import { AppointmentStatus, type Appointment } from "../sdk/appointmentsTypes";

export default function AppointmentWorkflowAction({ appointment, onCheckIn }: {
  appointment: Appointment;
  onCheckIn: (appointment: Appointment) => void;
}) {
  const { t } = useTranslation("appointments");
  const can = usePermissions();
  const canManage = useCanManageClinicalRecord();

  if (appointment.visitId !== null) {
    return canManage("visits.read", appointment.doctorId) ? (
      <Button size="sm" variant="outline" nativeButton={false} render={<Link to={`/visits/${appointment.visitId}`} />}>
        <ClipboardList aria-hidden="true" />{t("actions.viewVisit")}
      </Button>
    ) : null;
  }

  if (appointment.status === AppointmentStatus.Scheduled && can("appointments.checkIn")) {
    return <Button size="sm" onClick={() => onCheckIn(appointment)}>
      <UserCheck aria-hidden="true" />{t("transitions.check-in.action")}
    </Button>;
  }

  if (isAppointmentReadyForVisit(appointment) && canManage("visits.create", appointment.doctorId)) {
    return <Button size="sm" nativeButton={false} render={<Link to={`/visits?appointmentId=${appointment.appointmentId}`} />}>
      <ClipboardPlus aria-hidden="true" />{t("actions.startVisit")}
    </Button>;
  }

  return null;
}
