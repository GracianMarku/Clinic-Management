import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

export default function DocumentPopup({ title, description, busy, wide, onClose, children }: {
  title: string; description: string; busy?: boolean; wide?: boolean; onClose: () => void; children: ReactNode;
}) {
  const { t } = useTranslation("documents");
  return <Dialog.Root open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Backdrop className="fixed inset-0 z-40 bg-slate-950/35" />
      <Dialog.Popup className={`fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 outline-none sm:p-6 ${wide ? "max-w-5xl" : "max-w-xl"}`}>
        <Dialog.Title className="pr-10 text-lg font-semibold wrap-anywhere">{title}</Dialog.Title>
        <Dialog.Description className="mt-2 mb-5 text-sm text-slate-500 wrap-anywhere">{description}</Dialog.Description>
        <Dialog.Close render={<Button variant="ghost" size="icon-lg" disabled={busy} />} className="absolute top-4 right-4" aria-label={t("actions.close")}><X aria-hidden="true" /></Dialog.Close>
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  </Dialog.Root>;
}
