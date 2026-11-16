import { ArrowRight, CalendarDays } from "lucide-react";
import { useTranslation } from "react-i18next";
import SiteLink from "./SiteLink";

export default function AppointmentCta() {
  const { t } = useTranslation("publicSite");
  return <section className="public-container public-cta-wrap"><div className="public-appointment-cta"><div><p className="public-eyebrow">{t("cta.eyebrow")}</p><h2>{t("cta.title")}</h2><p>{t("cta.description")}</p></div><div className="flex flex-col items-start gap-5"><SiteLink to="/book-appointment" variant="white"><CalendarDays aria-hidden="true" />{t("nav.book")}</SiteLink><SiteLink to="/contact" variant="outline" className="h-auto border-0 p-0 text-teal-50 hover:bg-transparent hover:text-white">{t("actions.contact")}<ArrowRight aria-hidden="true" /></SiteLink></div></div></section>;
}
