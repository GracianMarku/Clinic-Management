import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "../../modules/auth/pages/LoginPage";
import MainLayout from "../../components/layout/MainLayout";
import DashboardPage  from "../../modules/dashboard/pages/DashboardPage";
import PatientsProvider from "../../modules/patients/components/PatientsProvider";
import PatientsPage from "../../modules/patients/pages/PatientsPage";
import PatientDetailsPage from "../../modules/patients/pages/PatientDetailsPage";
import AppointmentsProvider from "../../modules/appointments/components/AppointmentsProvider";
import AppointmentsPage from "../../modules/appointments/pages/AppointmentsPage";
import UsersPage from "../../modules/users/pages/UsersPage";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />}/>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/appointments" element={<AppointmentsProvider />}>
            <Route index element={<AppointmentsPage />} />
          </Route>
          <Route path="/patients" element={<PatientsProvider />}>
            <Route index element={<PatientsPage />} />
            <Route path=":id" element={<PatientDetailsPage />} />
          </Route>

          <Route path="/users" element={<UsersPage />} />
        </Route>

        <Route path="*" element={<h1>404 - Page not found</h1>} />
      </Routes>
    </BrowserRouter>
  );
}
