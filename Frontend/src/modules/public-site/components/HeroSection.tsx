import { ArrowRight, HeartPulse, MoveUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import SiteLink from "./SiteLink";

export default function HeroSection() {
  const { t } = useTranslation("publicSite");
  return <section className="public-hero">
    <div className="public-container public-hero-grid">
      <div className="public-hero-copy">
        <p className="public-eyebrow"><span className="public-dot" />{t("hero.eyebrow")}</p>
        <h1>{t("hero.title")}<span>{t("hero.accent")}</span></h1>
        <p className="public-lead">{t("hero.description")}</p>
        <div className="mt-8 flex flex-wrap gap-3"><SiteLink to="/book-appointment">{t("nav.book")}<ArrowRight aria-hidden="true" /></SiteLink><SiteLink to="/contact" variant="outline">{t("actions.contact")}</SiteLink></div>
        <div className="public-hero-note"><span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-teal-900/15"><HeartPulse className="size-5" aria-hidden="true" /></span><p>{t("hero.note")}</p></div>
      </div>
      <figure className="public-hero-figure">
        <div className="public-hero-image-wrap"><img src="/images/public-site/clinic-interior-1400.webp" srcSet="/images/public-site/clinic-interior-640.webp 640w, /images/public-site/clinic-interior-1400.webp 1400w" sizes="(min-width: 1280px) 570px, (min-width: 768px) 50vw, 100vw" width={1400} height={1050} alt={t("images.interior")} fetchPriority="high" className="public-hero-image" /></div>
        <div className="public-hero-image-label"><span className="public-plus-grid" aria-hidden="true">+ +<br />+ +</span><p>{t("hero.imageTitle")}<span>{t("hero.imageSubtitle")}</span></p><MoveUpRight className="size-5" aria-hidden="true" /></div>
        <figcaption>{t("images.illustrative")}</figcaption>
      </figure>
    </div>
    <div className="public-container"><div className="public-hero-path"><span>{t("hero.pathLabel")}</span>{["explore", "understand", "connect"].map((key, i) => <div key={key}><span className="public-path-number">0{i + 1}</span><p>{t(`hero.path.${key}`)}</p>{i < 2 && <ArrowRight className="hidden size-4 text-teal-700/40 lg:block" aria-hidden="true" />}</div>)}</div></div>
  </section>;
}
