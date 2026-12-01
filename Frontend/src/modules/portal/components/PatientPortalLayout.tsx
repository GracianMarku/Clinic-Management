import { useTranslation } from "react-i18next";
import { NavLink, Outlet } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { clearAuthSession } from "@/modules/auth/authSession";
import SessionQueries from "@/modules/auth/components/SessionQueries";
import { useAuthSession } from "@/modules/auth/hooks/useAuthSession";

export default function PatientPortalLayout() {
  const { t, i18n } = useTranslation("layout");
  const session = useAuthSession();
  if (!session) return null;

  return <SessionQueries key={session.version}>
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-base font-semibold">{t("portal.title")}</p>
            <p className="text-xs text-slate-500">{t("roles.Patient")}</p>
          </div>
          <div className="flex items-center gap-3">
            <select aria-label={t("header.language")} value={i18n.resolvedLanguage} onChange={(event) => void i18n.changeLanguage(event.target.value)} className="rounded-lg border border-slate-200 p-2 text-sm">
              <option value="sq" lang="sq">Shqip</option>
              <option value="en" lang="en">English</option>
            </select>
            <Button variant="outline" onClick={clearAuthSession}>{t("sidebar.logout")}</Button>
          </div>
          <nav aria-label={t("portal.title")} className="flex w-full flex-wrap gap-2">
            {(["visits", "prescriptions"] as const).map((section) => (
              <NavLink key={section} to={section} className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100"}`}>
                {t(`portal.${section}`)}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-4 sm:p-6"><Outlet /></main>
    </div>
  </SessionQueries>;
}
