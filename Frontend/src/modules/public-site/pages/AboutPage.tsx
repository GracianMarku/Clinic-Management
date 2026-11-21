import { HeartHandshake, Leaf, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import PageIntro from "../components/PageIntro";
import AboutSection from "../components/AboutSection";
import AppointmentCta from "../components/AppointmentCta";
import SectionHeading from "../components/SectionHeading";

export default function AboutPage() {
  const { t } = useTranslation("publicSite");
  const cards = [{ key: "mission", icon: HeartHandshake }, { key: "approach", icon: MessageCircle }, { key: "environment", icon: Leaf }] as const;
  return <><PageIntro page="about" /><AboutSection full />
    <section className="public-section"><div className="public-container"><SectionHeading eyebrow={t("about.principlesEyebrow")} title={t("about.principlesTitle")} />
      <div className="public-principle-grid">{cards.map(({key, icon: Icon}) => <article key={key}><Icon className="mb-5 size-7 text-teal-800" strokeWidth={1.5} aria-hidden="true" /><h2>{t(`about.principles.${key}.title`)}</h2><p>{t(`about.principles.${key}.description`)}</p></article>)}</div>
    </div></section><AppointmentCta /></>;
}
