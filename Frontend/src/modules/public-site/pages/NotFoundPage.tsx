import { useTranslation } from "react-i18next";
import SiteLink from "../components/SiteLink";

export default function NotFoundPage() {
  const { t } = useTranslation("publicSite");
  return <section className="public-section public-container py-24"><p className="public-eyebrow">404</p><h1 className="public-subtitle">{t("notFound.title")}</h1><p className="public-lead my-6">{t("notFound.description")}</p><SiteLink to="/">{t("notFound.back")}</SiteLink></section>;
}
