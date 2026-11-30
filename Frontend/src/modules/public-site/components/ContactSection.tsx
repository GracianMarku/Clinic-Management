import { ArrowUpRight, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { clinicContent, emailLink, localized, phoneLink, webLink } from "../data/clinicContent";
import SectionHeading from "./SectionHeading";

export default function ContactSection({ full = false }: { full?: boolean }) {
  const { t, i18n } = useTranslation("publicSite");
  const phone = phoneLink(); const email = emailLink(); const map = webLink(clinicContent.mapUrl);
  const items = [
    { key: "phone", icon: Phone, value: clinicContent.phone, href: phone },
    { key: "email", icon: Mail, value: clinicContent.email, href: email },
    { key: "address", icon: MapPin, value: clinicContent.address ? localized(clinicContent.address, i18n.resolvedLanguage) : null, href: map },
  ];
  return <section className="public-section public-contact-section"><div className="public-container">
    {!full && <SectionHeading eyebrow={t("contact.eyebrow")} title={t("contact.previewTitle")} description={t("contact.previewDescription")} />}
    <div className="public-contact-grid"><div><div className="public-contact-items">{items.map(({ key, icon: Icon, value, href }) => <div key={key} className="public-contact-item"><span className="public-contact-icon"><Icon className="size-5" strokeWidth={1.5} aria-hidden="true" /></span><div className="min-w-0"><h2>{t(`contact.${key}`)}</h2>{value ? href ? <a href={href} target={key === "address" ? "_blank" : undefined} rel={key === "address" ? "noopener noreferrer" : undefined} className="public-contact-value">{value}<ArrowUpRight className="size-4 shrink-0" aria-hidden="true" /></a> : <p className="public-contact-value">{value}</p> : <p className="public-pending">{t(`contact.pending.${key}`)}</p>}</div></div>)}</div>
      <div className="public-hours"><Clock3 className="size-5 shrink-0 text-teal-800" aria-hidden="true" /><div className="w-full"><h2>{t("contact.hours")}</h2>{clinicContent.openingHours.length ? <dl className="mt-3 space-y-2">{clinicContent.openingHours.map((row) => <div key={row.label.en} className="flex flex-wrap justify-between gap-x-5 gap-y-1 text-sm"><dt>{localized(row.label, i18n.resolvedLanguage)}</dt><dd>{row.hours}</dd></div>)}</dl> : <p className="public-pending">{t("contact.pending.hours")}</p>}</div></div>
    </div><div className="public-map-placeholder"><span className="public-map-pin"><MapPin className="size-8" strokeWidth={1.5} aria-hidden="true" /></span><h2>{t(map ? "contact.mapReady" : "contact.mapPending")}</h2><p>{t(map ? "contact.mapDescription" : "contact.mapPendingDescription")}</p>{map && <a href={map} target="_blank" rel="noopener noreferrer" className="public-text-link mt-5">{t("contact.directions")}<ArrowUpRight className="size-4" aria-hidden="true" /></a>}</div></div>
    {full && <div className="public-online-note"><Mail className="size-6 shrink-0 text-teal-800" aria-hidden="true" /><div><h2>{t("contact.onlineTitle")}</h2><p>{t("contact.onlineDescription")}</p></div></div>}
  </div></section>;
}
