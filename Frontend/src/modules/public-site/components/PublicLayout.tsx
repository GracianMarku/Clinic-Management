import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { clinicContent, localized, publicNavigation } from "../data/clinicContent";
import PublicHeader from "./PublicHeader";
import PublicFooter from "./PublicFooter";
import "../public-site.css";

export default function PublicLayout() {
  const { pathname, hash } = useLocation();
  const { t, i18n } = useTranslation("publicSite");
  useEffect(() => {
    const previousTitle = document.title;
    const description = document.querySelector('meta[name="description"]');
    const previousDescription = description?.getAttribute("content") ?? "";
    return () => {
      document.title = previousTitle;
      description?.setAttribute("content", previousDescription);
    };
  }, []);
  useEffect(() => {
    const page = publicNavigation.find((item) => item.path === pathname)?.key ?? (pathname === "/book-appointment" ? "book" : "notFound");
    const brand = clinicContent.name ? localized(clinicContent.name, i18n.resolvedLanguage) : t("brand.name");
    document.title = `${t(`nav.${page}`)} | ${brand}`;
    const description = document.querySelector('meta[name="description"]');
    description?.setAttribute("content", t("meta.description"));
  }, [pathname, t, i18n.resolvedLanguage]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (hash) {
        let id = hash.slice(1);
        try { id = decodeURIComponent(id); } catch { /* Keep malformed hashes inert. */ }
        document.getElementById(id)?.scrollIntoView();
      }
      else { window.scrollTo(0, 0); document.getElementById("public-main")?.focus({ preventScroll: true }); }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return <div className="public-site">
    <a className="public-skip" href="#public-main">{t("nav.skip")}</a>
    <PublicHeader />
    <main id="public-main" tabIndex={-1} className="outline-none"><Outlet /></main>
    <PublicFooter />
  </div>;
}
