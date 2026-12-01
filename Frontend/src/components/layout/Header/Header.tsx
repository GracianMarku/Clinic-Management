import { useAuthSession } from "@/modules/auth/hooks/useAuthSession";
import { useTranslation } from "react-i18next";
import { Menu } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Button } from "../../ui/button";
import { sidebarItems } from "../Sidebar/sidebarItems";

interface HeaderProps {
  sidebarOpen: boolean;
  onOpenSidebar: () => void;
}

export default function Header({ sidebarOpen, onOpenSidebar }: HeaderProps) {
  const { t, i18n } = useTranslation("layout");
  const session = useAuthSession();
  const { pathname } = useLocation();
  const titleKey = sidebarItems.findLast((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))?.labelKey ?? "brand.name";

  return (
    <header className="flex min-h-20 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <Button id="sidebar-toggle" variant="ghost" size="icon-lg" className="lg:hidden" aria-label={t("header.openNavigation")} aria-haspopup="dialog" aria-expanded={sidebarOpen} aria-controls={sidebarOpen ? "mobile-sidebar" : undefined} onClick={onOpenSidebar}>
          <Menu aria-hidden="true" />
        </Button>
        <p className="truncate text-sm font-semibold text-slate-800">{t(titleKey)}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <label className="sr-only" htmlFor="clinic-language">{t("header.language")}</label>
        <select
          id="clinic-language"
          value={i18n.resolvedLanguage ?? "sq"}
          onChange={(event) => { void i18n.changeLanguage(event.target.value); }}
          className="h-9 max-w-28 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none focus-visible:border-teal-700 focus-visible:ring-2 focus-visible:ring-teal-700/30"
        >
          <option value="sq" lang="sq">Shqip</option>
          <option value="en" lang="en">English</option>
        </select>
        <div className="flex items-center gap-3" aria-label={session && t(`roles.${session.role}`)}>
          <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600" aria-hidden="true">{session?.email.slice(0, 2).toUpperCase()}</span>
          <div className="hidden max-w-52 sm:block">
            <p className="truncate text-sm font-medium text-slate-800" title={session?.email}>{session?.email}</p>
            <p className="text-xs text-slate-500">{session && t(`roles.${session.role}`)}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
