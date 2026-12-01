import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { appointmentDate } from "../../appointments/appointmentUtils";
import AppointmentPopupFrame from "../../appointments/popups/AppointmentPopupFrame";
import { useDeleteUser, useUpcomingAppointments } from "../hooks/useUsers";
import { userMutationError } from "../sdk/userErrors";
import type { User } from "../sdk/usersTypes";

export default function DeleteUserPopup({ user, onClose, onDeleted }: {
  user: User;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const { t, i18n } = useTranslation("users");
  const check = useUpcomingAppointments(user.id);
  const deletion = useDeleteUser(user.id);
  const submitting = useRef(false);
  const appointments = check.isSuccess && check.fetchStatus === "idle" ? check.data : undefined;
  const error = deletion.isError ? userMutationError(deletion.error, "errors.delete") : null;
  const name = user.fullName || user.email || user.id;
  const dateTimes = new Intl.DateTimeFormat(i18n.resolvedLanguage, { dateStyle: "long", timeStyle: "short", hour12: false });

  function remove() {
    if (!appointments || appointments.length || submitting.current) return;
    submitting.current = true;
    deletion.mutate(false, {
      onSuccess: onDeleted,
      onSettled: () => { submitting.current = false; },
    });
  }

  return (
    <AppointmentPopupFrame
      open
      onClose={onClose}
      busy={deletion.isPending}
      title={t("delete.title")}
      description={t(appointments ? "delete.confirm" : "delete.checkDescription", { name })}
    >
      {check.isError && check.fetchStatus === "idle" ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-destructive">{t("errors.appointmentCheck")}</p>
          <Button variant="outline" onClick={() => void check.refetch()}>{t("actions.retry")}</Button>
        </div>
      ) : !appointments ? (
        <p role="status" className="text-sm text-slate-500">{t("delete.checking")}</p>
      ) : appointments.length > 0 && (
        <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-semibold">{t("delete.upcoming", { count: appointments.length })}</p>
          <p>{t("delete.reassign")}</p>
          <p className="text-xs">{t("delete.timezone", { timezone: dateTimes.resolvedOptions().timeZone })}</p>
          <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5">
            {appointments.map((appointment) => (
              <li key={appointment.appointmentId}>
                {dateTimes.formatRange(appointmentDate(appointment.startTime), appointmentDate(appointment.endTime))}
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p role="alert" className="mt-4 text-sm text-destructive">{t(error.key)} {error.detail}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2" aria-busy={deletion.isPending}>
        <Button variant="outline" disabled={deletion.isPending} onClick={onClose}>{t("actions.cancel")}</Button>
        {appointments && (
          <Button variant="destructive" disabled={deletion.isPending || appointments.length > 0} onClick={remove}>
            {t(deletion.isPending ? "actions.deleting" : "actions.delete")}
          </Button>
        )}
      </div>
    </AppointmentPopupFrame>
  );
}
