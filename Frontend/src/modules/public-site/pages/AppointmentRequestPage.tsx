import { ArrowRight, CalendarDays, Check, Mail, MessageCircle, Phone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import AppointmentRequestPopup from "../components/AppointmentRequestPopup";
import PageIntro from "../components/PageIntro";
import SiteLink from "../components/SiteLink";
import { clinicContent, emailLink, phoneLink } from "../data/clinicContent";

export default function AppointmentRequestPage() {
  const { t } = useTranslation("publicSite");
  const { key } = useLocation();
  const [dismissed, setDismissed] = useState<string | null>(null);
  const phone = phoneLink(); const email = emailLink();
  const steps = [{ key: "explore", icon: CalendarDays }, { key: "contact", icon: MessageCircle }, { key: "confirm", icon: Check }] as const;
  return <><PageIntro page="booking" />
    <section className="public-section"><div className="public-container public-booking-grid">
      <div><p className="public-eyebrow">{t("booking.stepsEyebrow")}</p><h2 className="public-subtitle">{t("booking.stepsTitle")}</h2><ol className="public-booking-steps">{steps.map(({ key, icon: Icon }, index) => <li key={key}><span><Icon className="size-5" aria-hidden="true" /></span><div><p className="public-eyebrow">{t("booking.step", { number: index + 1 })}</p><h3>{t(`booking.steps.${key}.title`)}</h3><p>{t(`booking.steps.${key}.description`)}</p></div></li>)}</ol></div>
      <aside className="public-booking-panel"><span className="public-service-icon"><CalendarDays className="size-7" aria-hidden="true" /></span><h2 className="mt-7">{t("booking.form.title")}</h2><p>{t("booking.confirmationNote")}</p>
        <Button className="mt-6 w-full rounded-full bg-teal-800 text-white hover:bg-teal-950" onClick={() => setDismissed(null)}>{t("nav.book")}</Button>
        {phone || email ? <div className="public-booking-contacts">{phone && <a href={phone}><Phone className="size-5" aria-hidden="true" /><span>{t("booking.call")}<strong>{clinicContent.phone}</strong></span><ArrowRight className="size-4 ml-auto" aria-hidden="true" /></a>}{email && <a href={email}><Mail className="size-5" aria-hidden="true" /><span>{t("booking.email")}<strong>{clinicContent.email}</strong></span><ArrowRight className="size-4 ml-auto" aria-hidden="true" /></a>}</div> : <p className="public-content-note mt-6">{t("booking.contactPending")}</p>}
        <SiteLink to="/contact" variant="outline" className="mt-7 w-full">{t("booking.contactOptions")}<ArrowRight aria-hidden="true" /></SiteLink>
      </aside>
    </div></section>
    {dismissed !== key && <AppointmentRequestPopup key={key} onClose={() => setDismissed(key)} />}
  </>;
}
