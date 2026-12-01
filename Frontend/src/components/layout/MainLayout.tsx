import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, Outlet } from "react-router-dom";
import { clearAuthSession } from "@/modules/auth/authSession";
import SessionQueries from "@/modules/auth/components/SessionQueries";
import { useAuthSession } from "@/modules/auth/hooks/useAuthSession";
import Sidebar from "./Sidebar/Sidebar";
import Header from "./Header/Header";

export default function MainLayout() {
  const session = useAuthSession();
  if (!session) return <Navigate to="/login" replace />;
  return <SessionQueries key={session.version}><AuthenticatedLayout /></SessionQueries>;
}

function AuthenticatedLayout() {
  const { t } = useTranslation("layout");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setSidebarOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <a href="#main-content" className="sr-only z-60 rounded-lg bg-white p-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{t("skipToContent")}</a>
      <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} onLogout={clearAuthSession} />
      <div className="min-w-0 lg:pl-64">
        <Header sidebarOpen={sidebarOpen} onOpenSidebar={() => setSidebarOpen(true)} />
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-400 p-4 outline-none sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
