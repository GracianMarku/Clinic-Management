import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import layoutSq from "../components/layout/translations/al.json";
import layoutEn from "../components/layout/translations/en.json";
import dashboardSq from "../modules/dashboard/translations/al.json";
import dashboardEn from "../modules/dashboard/translations/en.json";
import patientsSq from "../modules/patients/translations/al.json";
import patientsEn from "../modules/patients/translations/en.json";
import appointmentsSq from "../modules/appointments/translations/al.json";
import appointmentsEn from "../modules/appointments/translations/en.json";
import visitsSq from "../modules/visits/translations/al.json";
import visitsEn from "../modules/visits/translations/en.json";
import prescriptionsSq from "../modules/prescriptions/translations/al.json";
import prescriptionsEn from "../modules/prescriptions/translations/en.json";
import documentsSq from "../modules/documents/translations/al.json";
import documentsEn from "../modules/documents/translations/en.json";
import usersSq from "../modules/users/translations/al.json";
import usersEn from "../modules/users/translations/en.json";

import publicSiteSq from "../modules/public-site/translations/al.json";
import publicSiteEn from "../modules/public-site/translations/en.json";

const storageKey = "clinic-language";

function getInitialLanguage(): "sq" | "en" {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved === "en" || saved === "sq" ? saved : "sq";
  } catch {
    return "sq";
  }
}

// Keep persistence and document language in sync for every language change.
i18n.on("languageChanged", (language: string) => {
  document.documentElement.lang = language;
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // Language switching still works when browser storage is unavailable.
  }
});

void i18n.use(initReactI18next).init({
  resources: {
    sq: { layout: layoutSq, dashboard: dashboardSq, patients: patientsSq, appointments: appointmentsSq, visits: visitsSq, prescriptions: prescriptionsSq, documents: documentsSq, users: usersSq, publicSite: publicSiteSq },
    en: { layout: layoutEn, dashboard: dashboardEn, patients: patientsEn, appointments: appointmentsEn, visits: visitsEn, prescriptions: prescriptionsEn, documents: documentsEn, users: usersEn, publicSite: publicSiteEn },
  },
  lng: getInitialLanguage(),
  fallbackLng: "en",
  supportedLngs: ["sq", "en"],
  ns: ["layout", "dashboard", "patients", "appointments", "visits", "prescriptions", "documents", "users", "publicSite"],
  defaultNS: "layout",
  initAsync: false,
  interpolation: { escapeValue: false },
});

export default i18n;
