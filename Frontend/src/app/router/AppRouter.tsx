import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router-dom";
const LoginPage = lazy(() => import("../../modules/auth/pages/LoginPage"));
const MainLayout = lazy(() => import("../../components/layout/MainLayout"));
const DashboardPage = lazy(() => import("../../modules/dashboard/pages/DashboardPage"));
const PatientsProvider = lazy(() => import("../../modules/patients/components/PatientsProvider"));
const PatientsPage = lazy(() => import("../../modules/patients/pages/PatientsPage"));
const PatientDetailsPage = lazy(() => import("../../modules/patients/pages/PatientDetailsPage"));
const AppointmentsProvider = lazy(() => import("../../modules/appointments/components/AppointmentsProvider"));
const AppointmentsPage = lazy(() => import("../../modules/appointments/pages/AppointmentsPage"));
const VisitsProvider = lazy(() => import("../../modules/visits/components/VisitsProvider"));
const PrescriptionsProvider = lazy(() => import("../../modules/prescriptions/components/PrescriptionsProvider"));
const PrescriptionsPage = lazy(() => import("../../modules/prescriptions/pages/PrescriptionsPage"));
const PrescriptionDetailsPage = lazy(() => import("../../modules/prescriptions/pages/PrescriptionDetailsPage"));
const DocumentsProvider = lazy(() => import("../../modules/documents/components/DocumentsProvider"));
const DocumentsPage = lazy(() => import("../../modules/documents/pages/DocumentsPage"));
const DocumentDetailsPage = lazy(() => import("../../modules/documents/pages/DocumentDetailsPage"));
const VisitsPage = lazy(() => import("../../modules/visits/pages/VisitsPage"));
const VisitDetailsPage = lazy(() => import("../../modules/visits/pages/VisitDetailsPage"));
const UsersPage = lazy(() => import("../../modules/users/pages/UsersPage"));

const PublicLayout = lazy(() => import("../../modules/public-site/components/PublicLayout"));
const HomePage = lazy(() => import("../../modules/public-site/pages/HomePage"));
const AboutPage = lazy(() => import("../../modules/public-site/pages/AboutPage"));
const ServicesPage = lazy(() => import("../../modules/public-site/pages/ServicesPage"));
const DoctorsPage = lazy(() => import("../../modules/public-site/pages/DoctorsPage"));
const ContactPage = lazy(() => import("../../modules/public-site/pages/ContactPage"));
const AppointmentRequestPage = lazy(() => import("../../modules/public-site/pages/AppointmentRequestPage"));
const NotFoundPage = lazy(() => import("../../modules/public-site/pages/NotFoundPage"));

export default function AppRouter() {
  const { t } = useTranslation("publicSite");
  return (
    <BrowserRouter>
      <Suspense fallback={<div role="status" className="grid min-h-dvh place-items-center bg-white p-6 text-sm text-slate-600">{t("loading")}</div>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/book-appointment" element={<AppointmentRequestPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/appointments" element={<AppointmentsProvider />}>
            <Route index element={<AppointmentsPage />} />
          </Route>
          <Route path="/visits" element={<VisitsProvider />}>
            <Route index element={<VisitsPage />} />
            <Route path=":id" element={<VisitDetailsPage />} />
          </Route>
          <Route path="/prescriptions" element={<PrescriptionsProvider />}>
            <Route index element={<PrescriptionsPage />} />
            <Route path=":id" element={<PrescriptionDetailsPage />} />
          </Route>
          <Route path="/documents" element={<DocumentsProvider />}>
            <Route index element={<DocumentsPage />} />
            <Route path=":id" element={<DocumentDetailsPage />} />
          </Route>
          <Route path="/patients" element={<PatientsProvider />}>
            <Route index element={<PatientsPage />} />
            <Route path=":id" element={<PatientDetailsPage />} />
          </Route>

          <Route path="/users" element={<UsersPage />} />
        </Route>

      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
