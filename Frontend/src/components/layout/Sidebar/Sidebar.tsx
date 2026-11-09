import { Dialog } from "@base-ui/react/dialog";
import { HeartPulse, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import { Button } from "../../ui/button";
import { sidebarItems } from "./sidebarItems";

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation("layout");
  return (
    <>
      <div className="flex h-20 shrink-0 items-center gap-3 border-b border-slate-100 px-6">
        <span className="flex size-10 items-center justify-center rounded-xl bg-teal-700 text-white">
          <HeartPulse className="size-6" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold tracking-tight text-slate-900">{t("brand.name")}</p>
          <p className="mt-0.5 text-xs text-slate-500">{t("brand.tagline")}</p>
        </div>
      </div>
      <nav aria-label={t("sidebar.navigationLabel")} className="flex-1 space-y-1 overflow-y-auto px-3 py-6">
        <p className="mb-3 px-3 text-[11px] font-semibold tracking-widest text-slate-500 uppercase">{t("sidebar.workspace")}</p>
        {sidebarItems.map(({ path, labelKey, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                isActive ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`
            }
          >
            <Icon className="size-[18px] shrink-0" aria-hidden="true" />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>
      <div className="m-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs font-medium text-slate-700">{t("sidebar.footerTitle")}</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">{t("sidebar.footerDescription")}</p>
      </div>
    </>
  );
}

export default function Sidebar({ open, onOpenChange }: SidebarProps) {
  const { t } = useTranslation("layout");
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <SidebarContent />
      </aside>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-40 bg-slate-950/35" />
          <Dialog.Popup id="mobile-sidebar" finalFocus={() => document.getElementById(window.matchMedia("(min-width: 1024px)").matches ? "main-content" : "sidebar-toggle")} className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[90vw] flex-col bg-white outline-none">
            <Dialog.Title className="sr-only">{t("sidebar.title")}</Dialog.Title>
            <Dialog.Close render={<Button variant="ghost" size="icon" />} aria-label={t("sidebar.close")} className="absolute top-1 right-1">
              <X aria-hidden="true" />
            </Dialog.Close>
            <SidebarContent onNavigate={() => onOpenChange(false)} />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
