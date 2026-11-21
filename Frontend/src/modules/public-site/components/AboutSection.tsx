import { ArrowUpRight, Check } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import SectionHeading from "./SectionHeading";

export default function AboutSection({ full = false }: { full?: boolean }) {
  const { t } = useTranslation("publicSite");
  return <section className="public-section public-about">
  <div className="public-container public-about-grid">
    <figure className="public-about-figure">
      <img src="/images/public-site/stethoscope-1000.webp" alt={t("images.stethoscope")} width={1000} height={667} loading="lazy" decoding="async" />
        <figcaption>{t("images.illustrative")}</figcaption>
        
        <div className="public-about-caption">
          <span className="public-eyebrow">{t("about.imageEyebrow")}</span>
          <p>{t("about.imageTitle")}</p>
        </div>
    </figure>

    <div><SectionHeading eyebrow={t("about.eyebrow")} title={t("about.previewTitle")} description={t("about.description")} />
      <p className="public-content-note">{t("about.contentNotice")}</p>
      <ul className="public-value-list">{["listening", "clarity", "respect"].map((key) => 
        <li key={key}><span><Check className="size-4" aria-hidden="true" /></span>
      
      <div>
        <h3>{t(`about.values.${key}.title`)}</h3><p>{t(`about.values.${key}.description`)}</p>
      </div>
        </li>)}
      </ul>
      {!full && <Link to="/about" className="public-text-link mt-8">{t("actions.about")}<ArrowUpRight className="size-4" aria-hidden="true" /></Link>}
    </div>
  </div>
  </section>;
}
