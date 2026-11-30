import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function PageIntro({ page }: { page: "about" | "services" | "doctors" | "contact" | "booking" }) {
  const { t } = useTranslation("publicSite");
  return <section className="public-page-intro"><div className="public-container">
    <nav aria-label={t("nav.breadcrumb")} className="mb-9 flex items-center gap-3 text-xs text-slate-500"><Link to="/">{t("nav.home")}</Link><ArrowRight className="size-3" aria-hidden="true" /><span aria-current="page">{t(`${page}.eyebrow`)}</span></nav>
    <p className="public-eyebrow">{t(`${page}.eyebrow`)}</p><h1>{t(`${page}.title`)}</h1><p className="public-lead max-w-2xl">{t(`${page}.intro`)}</p>
  </div></section>;
}
