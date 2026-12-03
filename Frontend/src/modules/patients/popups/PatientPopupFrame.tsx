import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  showDescription?: boolean;
  children: ReactNode;
}
export default function PatientPopupFrame({ open, onOpenChange, title, description, showDescription = false, children }: Props) {
  const { t } = useTranslation("patients");
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-slate-950/35" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 outline-none data-nested:z-70 data-nested:shadow-xl sm:p-6">
          <Dialog.Title className="pr-10 text-lg font-semibold tracking-tight">{title}</Dialog.Title>
          {showDescription && description && <Dialog.Description className="mt-2 text-sm text-slate-600">{description}</Dialog.Description>}
          <Dialog.Close render={<Button variant="ghost" size="icon-lg" />} className="absolute top-4 right-4" aria-label={t("actions.close")}><X aria-hidden="true" /></Dialog.Close>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
