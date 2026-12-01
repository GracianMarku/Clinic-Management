import { Menu } from "@base-ui/react/menu";
import { CalendarX, Ellipsis, Eye, Pencil, Trash2, UserX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { canMarkNoShow, canReschedule } from "../appointmentUtils";
import type { Appointment } from "../sdk/appointmentsTypes";

const menuItem = "flex cursor-default items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-highlighted:bg-slate-100 [&_svg]:size-4 [&_svg]:shrink-0";

export default function AppointmentActionsMenu({ appointment, patientName, onDetails, onEdit, onNoShow, onCancel, onDelete }: {
  appointment: Appointment;
  patientName: string;
  onDetails: () => void;
  onEdit: () => void;
  onNoShow: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation("appointments");
  const can = usePermissions();
  const reschedulable = canReschedule(appointment);
  const label = t("actions.menuFor", { name: patientName, id: appointment.appointmentId });

  return <Menu.Root>
    <Menu.Trigger render={<Button variant="outline" size="icon-lg" />} aria-label={label} title={t("actions.menu")}>
      <Ellipsis aria-hidden="true" />
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner align="end" sideOffset={6} className="z-40">
        <Menu.Popup aria-label={label} className="min-w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
          <Menu.Item className={menuItem} onClick={onDetails}><Eye aria-hidden="true" />{t("actions.details")}</Menu.Item>
          {can("appointments.update") && (reschedulable || can("appointments.notes.write")) &&
            <Menu.Item className={menuItem} onClick={onEdit}><Pencil aria-hidden="true" />{t("actions.edit")}</Menu.Item>}
          {can("appointments.noShow") && canMarkNoShow(appointment) &&
            <Menu.Item className={menuItem} onClick={onNoShow}><UserX aria-hidden="true" />{t("transitions.no-show.action")}</Menu.Item>}
          {can("appointments.cancel") && reschedulable &&
            <Menu.Item className={menuItem} onClick={onCancel}><CalendarX aria-hidden="true" />{t("transitions.cancel.action")}</Menu.Item>}
          {can("appointments.delete") && appointment.visitId === null &&
            <Menu.Item className={`${menuItem} text-destructive data-highlighted:bg-red-50`} onClick={onDelete}><Trash2 aria-hidden="true" />{t("actions.delete")}</Menu.Item>}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>;
}
