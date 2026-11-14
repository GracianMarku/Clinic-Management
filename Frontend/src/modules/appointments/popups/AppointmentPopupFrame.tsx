import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export default function AppointmentPopupFrame({ open, onClose, title, description, busy = false, children }: { open: boolean; onClose: () => void; title: string; description?: string; busy?: boolean; children: ReactNode }) {
  const { t } = useTranslation("appointments");
  return <Dialog.Root open={open} onOpenChange={(value) => { if (!value && !busy) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-40 bg-slate-950/35" />
      <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 outline-none sm:p-6">
        <Dialog.Title className="pr-10 text-lg font-semibold tracking-tight">{title}</Dialog.Title>
        <Dialog.Description className="mt-2 mb-5 text-sm leading-6 text-slate-500">{description ?? t("form.description")}</Dialog.Description>
        <Dialog.Close render={<Button variant="ghost" size="icon-lg" disabled={busy} />} className="absolute top-4 right-4" aria-label={t("actions.close")}><X aria-hidden="true" /></Dialog.Close>
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
