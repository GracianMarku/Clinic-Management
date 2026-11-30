import { ArrowUpRight, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { clinicContent, emailLink, localized, phoneLink, publicNavigation, publicServices, webLink } from "../data/clinicContent";
import { PublicBrand } from "./PublicHeader";

export default function PublicFooter() {
  const { t, i18n } = useTranslation("publicSite");
  const phone = phoneLink(); const email = emailLink();
  return <footer className="public-footer"><div className="public-container">
    <div className="public-footer-grid"><div><PublicBrand /><p className="mt-6 max-w-xs text-sm leading-7 text-slate-500">{t("footer.description")}</p><p className="mt-3 text-xs leading-6 text-slate-500">{t("footer.contentNotice")}</p></div>
      <div><h2>{t("footer.explore")}</h2><ul>{publicNavigation.map(({ path, key }) => <li key={path}><Link to={path}>{t(`nav.${key}`)}</Link></li>)}</ul></div>
      <div><h2>{t("nav.services")}</h2><ul>{publicServices.map((service) => <li key={service.id}><Link to={`/services#${service.id}`}>{localized(service.name, i18n.resolvedLanguage)}</Link></li>)}</ul></div>
      <div><h2>{t("footer.visit")}</h2><ul className="public-footer-contact"><li><MapPin aria-hidden="true" /><span>{clinicContent.address ? localized(clinicContent.address, i18n.resolvedLanguage) : t("contact.pending.address")}</span></li><li><Phone aria-hidden="true" />{phone ? <a href={phone}>{clinicContent.phone}</a> : <span>{t("contact.pending.phone")}</span>}</li><li><Mail aria-hidden="true" />{email ? <a href={email}>{clinicContent.email}</a> : <span>{t("contact.pending.email")}</span>}</li><li><Clock3 aria-hidden="true" /><span>{clinicContent.openingHours.length ? clinicContent.openingHours.map((row) => `${localized(row.label, i18n.resolvedLanguage)}: ${row.hours}`).join(" / ") : t("contact.pending.hours")}</span></li></ul></div>
    </div>
    <div className="public-footer-bottom"><p>{t("footer.copyright", { year: new Date().getFullYear(), name: clinicContent.name ? localized(clinicContent.name, i18n.resolvedLanguage) : t("brand.name") })}</p><div className="flex flex-wrap gap-4">{clinicContent.socialLinks.filter((social) => webLink(social.url)).map((social) => <a key={social.url} href={webLink(social.url)} target="_blank" rel="noopener noreferrer">{social.label}<ArrowUpRight className="size-3" aria-hidden="true" /></a>)}<Link to="/contact">{t("footer.questions")}</Link></div></div>
  </div></footer>;
}
