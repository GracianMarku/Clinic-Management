import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/modules/auth/hooks/useAuthSession";
import { useCanManageClinicalRecord } from "@/modules/auth/hooks/usePermissions";
import { isAppointmentReadyForVisit } from "../../appointments/appointmentUtils";
import { getAppointment } from "../../appointments/sdk/appointmentsApi";
import VisitForm from "../components/VisitForm";
import { useVisitResource, useVisits } from "../hooks/useVisits";
import VisitPopupFrame from "./VisitPopupFrame";

export default function CreateVisitPopup({ onClose, appointmentId }: { onClose: () => void; appointmentId?: number }) {
  const { t } = useTranslation("visits");
  const { createVisit } = useVisits();
  const role = useAuthSession()?.role;
  const canManage = useCanManageClinicalRecord();
  const load = useCallback((signal: AbortSignal) => getAppointment(appointmentId!, signal), [appointmentId]);
  const appointment = useVisitResource(appointmentId ? load : undefined);
  const selected = appointment.data;

  if (appointmentId && (appointment.isLoading || !selected || appointment.error ||
    !isAppointmentReadyForVisit(selected) || !canManage("visits.create", selected.doctorId))) {
    const error = appointment.error ?? (selected && !canManage("visits.create", selected.doctorId) ? "errors.forbidden" : "errors.appointmentStatus");
    return <VisitPopupFrame title={t("actions.add")} description={t("form.description")} onClose={onClose} busy={false}>
      {appointment.isLoading ? <p role="status">{t("form.loadingAppointments")}</p> :
        <div role="alert" className="space-y-3 text-sm text-destructive">
          <p>{t(error)}</p>
          <Button variant="outline" onClick={appointment.refresh}>{t("actions.retry")}</Button>
        </div>}
    </VisitPopupFrame>;
  }

  return <VisitForm title={t("actions.add")} appointment={selected} onClose={onClose}
    onSave={({ appointmentId, patientId, doctorId, ...details }) => createVisit(appointmentId === null
      ? { ...details, patientId, ...(role === "Doctor" ? {} : { doctorId }) }
      : { ...details, appointmentId })} />;
}
