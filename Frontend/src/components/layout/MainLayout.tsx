import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar/Sidebar";
import Header from "./Header/Header";

export default function MainLayout() {
  const { t } = useTranslation("layout");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [queryClient] = useState(() => new QueryClient());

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
      <Sidebar open={sidebarOpen} onOpenChange={setSidebarOpen} />
      <div className="min-w-0 lg:pl-64">
        <Header sidebarOpen={sidebarOpen} onOpenSidebar={() => setSidebarOpen(true)} />
        <main id="main-content" tabIndex={-1} className="mx-auto max-w-400 p-4 outline-none sm:p-6 lg:p-8">
          <QueryClientProvider client={queryClient}>
            <Outlet />
          </QueryClientProvider>
        </main>
      </div>
    </div>
  );
}
