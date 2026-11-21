import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowUpRight, CalendarDays, Menu, Plus, X } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { clinicContent, localized, publicNavigation } from "../data/clinicContent";
import SiteLink from "./SiteLink";

export function PublicBrand() {
  const { t, i18n } = useTranslation("publicSite");
  return <Link to="/" className="public-brand" aria-label={t("nav.home")}>
    <span className="public-brand-mark"><Plus aria-hidden="true" strokeWidth={2.7} /></span>
    <span><span className="public-brand-name">{clinicContent.name ? localized(clinicContent.name, i18n.resolvedLanguage) : t("brand.name")}</span><span className="public-brand-tagline">{t("brand.tagline")}</span></span>
  </Link>;
}

export default function PublicHeader() {
  const { t, i18n } = useTranslation("publicSite");
  const [open, setOpen] = useState(false);
  const links = publicNavigation.map(({ path, key }) => <NavLink end={path === "/"} key={path} to={path} onClick={() => setOpen(false)}
    className={({ isActive }) => `public-nav-link ${isActive ? "public-nav-active" : ""}`}>{t(`nav.${key}`)}</NavLink>);
  return <header className="public-header">
    <div className="public-topbar"><div className="public-container flex items-center justify-between gap-4"><p>{t("header.welcome")}</p><span className="hidden sm:inline">{t("header.information")}</span></div></div>
    <div className="public-container flex min-h-23 items-center justify-between gap-4">
      <PublicBrand />
      <nav aria-label={t("nav.main")} className="hidden items-center gap-7 xl:flex">{links}</nav>
      <div className="flex items-center gap-2 sm:gap-4">
        <label className="sr-only" htmlFor="public-language">{t("nav.language")}</label>
        <select id="public-language" value={i18n.resolvedLanguage === "en" ? "en" : "sq"} onChange={(event) => { void i18n.changeLanguage(event.target.value); }} className="public-language">
          <option value="sq" lang="sq">Shqip</option><option value="en" lang="en">English</option>
        </select>
        <Link to="/login" className="public-login hidden xl:inline-flex">{t("nav.login")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link>
        <SiteLink to="/book-appointment" className="hidden sm:inline-flex"><CalendarDays aria-hidden="true" />{t("nav.book")}</SiteLink>
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger render={<Button variant="ghost" size="icon-lg" />} className="xl:hidden" aria-label={t("nav.open")}><Menu aria-hidden="true" /></Dialog.Trigger>
          <Dialog.Portal><Dialog.Backdrop className="fixed inset-0 z-70 bg-slate-950/30" />
            <Dialog.Popup className="public-site public-mobile-menu fixed inset-y-0 right-0 z-80 flex w-full max-w-sm flex-col bg-white p-7 outline-none">
              <div className="flex items-center justify-between gap-3"><Dialog.Title className="text-xl font-semibold">{t("nav.menu")}</Dialog.Title><Dialog.Close render={<Button variant="ghost" size="icon-lg" />} aria-label={t("nav.close")}><X aria-hidden="true" /></Dialog.Close></div>
              <Dialog.Description className="mt-2 text-sm text-slate-500">{t("header.welcome")}</Dialog.Description>
              <nav aria-label={t("nav.main")} className="my-8 flex flex-col gap-2">{links}</nav>
              <div className="mt-auto grid gap-3"><SiteLink to="/book-appointment" className="w-full" onClick={() => setOpen(false)}>{t("nav.book")}<CalendarDays aria-hidden="true" /></SiteLink><Link to="/login" onClick={() => setOpen(false)} className="public-login justify-center py-4">{t("nav.login")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link></div>
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </div>
  </header>;
}
