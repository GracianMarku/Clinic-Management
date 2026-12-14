import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import AppointmentPopupFrame from "./AppointmentPopupFrame";

export default function AppointmentConfirmationDialog({
  title, description, confirmLabel, saving, error, destructive, onClose, onConfirm,
}: {
  title: string; description: string; confirmLabel: string; saving: boolean; error?: string | null;
  destructive?: boolean; onClose: () => void; onConfirm: () => void;
}) {
  const { t } = useTranslation("appointments");
  return <AppointmentPopupFrame open onClose={onClose} busy={saving} title={title} description={description}>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="mt-5 flex justify-end gap-2" aria-busy={saving}>
      <Button variant="outline" disabled={saving} onClick={onClose}>{t("actions.cancel")}</Button>
      <Button variant={destructive ? "destructive" : "default"} disabled={saving} onClick={onConfirm}>{confirmLabel}</Button>
    </div>
  </AppointmentPopupFrame>;
}
