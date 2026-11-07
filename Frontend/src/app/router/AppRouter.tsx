import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "../../components/layout/MainLayout";
import DashboardPage  from "../../modules/dashboard/pages/DashboardPage";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />}/>
          <Route path="/dashboard" element={<DashboardPage />} />
        </Route>

        <Route path="*" element={<h1>404 - Page not found</h1>} />
      </Routes>
    </BrowserRouter>
  );
}