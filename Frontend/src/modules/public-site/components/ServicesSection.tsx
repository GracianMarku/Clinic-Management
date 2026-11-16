import { ArrowDownRight, ArrowUpRight, HeartPulse, ShieldPlus, Stethoscope, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { localized, publicServices, servicesVerified, type ServiceId } from "../data/clinicContent";
import SectionHeading from "./SectionHeading";

const icons = { consultation: Stethoscope, prevention: ShieldPlus, family: UsersRound, followup: HeartPulse } satisfies Record<ServiceId, typeof Stethoscope>;
export default function ServicesSection({ full = false }: { full?: boolean }) {
  const { t, i18n } = useTranslation("publicSite");
  return <section className="public-section" aria-labelledby="services-heading"><div className="public-container">
    {!full && <div className="public-section-row"><div id="services-heading"><SectionHeading eyebrow={t("services.eyebrow")} title={t("services.previewTitle")} description={t("services.previewDescription")} /></div><Link className="public-text-link" to="/services">{t("actions.allServices")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link></div>}
    {full && <h2 id="services-heading" className="sr-only">{t("services.title")}</h2>}
    {!servicesVerified && <p className="public-content-note">{t("services.sampleNotice")}</p>}
    <div className="public-service-grid">{publicServices.map((service, index) => { const { id } = service; const Icon = icons[id]; return <article key={id} id={full ? id : undefined} className="public-service-card">
      <div className="mb-8 flex items-start justify-between"><span className="public-service-icon"><Icon className="size-7" strokeWidth={1.5} aria-hidden="true" /></span><span className="text-xs tracking-wider text-slate-400">0{index + 1}</span></div>
      <h3>{localized(service.name, i18n.resolvedLanguage)}</h3><p>{localized(service.description, i18n.resolvedLanguage)}</p>
      {full ? <div className="mt-6 border-t border-slate-200/80 pt-5"><p className="text-sm text-slate-600">{localized(service.detail, i18n.resolvedLanguage)}</p><Link to="/book-appointment" className="public-text-link mt-5">{t("actions.askAboutCare")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link></div> : <Link to={`/services#${id}`} className="public-service-link" aria-label={t("actions.learnAbout", { service: localized(service.name, i18n.resolvedLanguage) })}><span>{t("actions.learnMore")}</span><ArrowDownRight className="size-5" aria-hidden="true" /></Link>}
    </article>; })}</div>
  </div></section>;
}
