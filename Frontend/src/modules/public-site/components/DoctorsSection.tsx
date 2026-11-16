import { ArrowUpRight, UserRound, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { clinicContent, localized, webLink } from "../data/clinicContent";
import SectionHeading from "./SectionHeading";

export default function DoctorsSection({ full = false }: { full?: boolean }) {
  const { t, i18n } = useTranslation("publicSite");
  const doctors = full ? clinicContent.doctors : clinicContent.doctors.slice(0, 3);
  return <section className="public-section"><div className="public-container">
    {!full && <div className="public-section-row"><SectionHeading eyebrow={t("doctors.eyebrow")} title={t("doctors.previewTitle")} description={t("doctors.previewDescription")} /><Link to="/doctors" className="public-text-link">{t("actions.team")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link></div>}
    {doctors.length ? <div className="public-doctor-grid">{doctors.map((doctor) => <article key={doctor.id} className="public-doctor-card">
      <div className="public-doctor-photo">{doctor.photoUrl && (doctor.photoUrl.startsWith("/images/") || webLink(doctor.photoUrl)) ? <img src={doctor.photoUrl} alt={doctor.name} width={480} height={500} loading="lazy" decoding="async" /> : <UserRound className="size-20 text-teal-800/35" strokeWidth={1} aria-hidden="true" />}</div>
      <div className="p-6"><p className="public-eyebrow">{localized(doctor.specialty, i18n.resolvedLanguage)}</p><h2 className="text-xl font-semibold">{doctor.name}</h2>{doctor.biography && <p className="mt-3 text-sm leading-7 text-slate-600">{localized(doctor.biography, i18n.resolvedLanguage)}</p>}<Link to="/book-appointment" className="public-text-link mt-6">{t("nav.book")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link></div>
    </article>)}</div> : <div className="public-team-empty"><div className="public-team-illustration" aria-hidden="true"><span><UserRound /></span><span><UsersRound /></span><span><UserRound /></span></div><div><p className="public-eyebrow">{t("doctors.pendingLabel")}</p><h2>{t("doctors.pendingTitle")}</h2><p>{t("doctors.pendingDescription")}</p><Link to="/contact" className="public-text-link mt-5">{t("actions.contact")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link></div></div>}
  </div></section>;
}
