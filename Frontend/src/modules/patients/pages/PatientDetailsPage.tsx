import { useState } from "react";
import { ArrowLeft, Pencil, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import DemoNotice from "../components/DemoNotice";
import PatientHistory from "../components/PatientHistory";
import { usePatients } from "../hooks/usePatients";
import EditPatientPopup from "../popups/EditPatientPopup";

export default function PatientDetailsPage() {
  const { id } = useParams();
  const { patients } = usePatients();
  const { t, i18n } = useTranslation("patients");
  const [editing, setEditing] = useState(false);
  const patient = patients.find((item) => item.id === id);
  const backButton = <Button variant="outline" size="lg" nativeButton={false} render={<Link to="/patients" />}><ArrowLeft aria-hidden="true" />{t("actions.back")}</Button>;

  if (!patient) return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-semibold">{t("notFound.title")}</h1>
      <p className="text-sm text-slate-500">{t("notFound.description")}</p>
      {backButton}
    </section>
  );

  const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const personal = [
    { key: "name", value: `${patient.firstName} ${patient.lastName}` },
    { key: "dateOfBirth", value: dates.format(new Date(patient.dateOfBirth)) },
    { key: "gender", value: t(`gender.${patient.gender}`) },
    { key: "phone", value: patient.phone }, { key: "email", value: patient.email },
    { key: "address", value: patient.address },
    { key: "registeredAt", value: dates.format(new Date(patient.registeredAt)) },
  ];

  return (
    <div className="space-y-6">
      <div>{backButton}</div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 text-teal-700"><UserRound className="size-6" aria-hidden="true" /></span>
          <div className="min-w-0"><h1 className="break-words text-2xl font-semibold tracking-tight">{patient.firstName} {patient.lastName}</h1><p className="mt-1 text-sm text-slate-500">{t("fields.id")}: {patient.id}</p></div>
        </div>
        <Button size="lg" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>
      </div>
      <DemoNotice />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section aria-labelledby="personal-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 id="personal-heading" className="text-base font-semibold">{t("details.personal")}</h2>
          <p className="mt-2 text-xs leading-5 text-slate-500">{t("details.metadataNotice")}</p>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2">
            {personal.map(({ key, value }) => <div key={key} className="min-w-0"><dt className="text-xs text-slate-500">{t(`fields.${key}`)}</dt><dd className="mt-1.5 break-words text-sm font-medium text-slate-800">{value || t("notProvided")}</dd></div>)}
          </dl>
        </section>
        <section aria-labelledby="medical-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 id="medical-heading" className="text-base font-semibold">{t("details.medical")}</h2>
          <h3 className="mt-5 text-xs font-medium text-slate-500">{t("details.allergies")}</h3>
          {patient.allergies.length ? <ul className="mt-2 space-y-2">{patient.allergies.map((allergy) => <li key={allergy.allergen} className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-sm text-amber-900">{allergy.allergen}</li>)}</ul> : <p className="mt-2 text-sm text-slate-600">{t("details.noAllergyData")}</p>}
          <h3 className="mt-5 text-xs font-medium text-slate-500">{t("fields.notes")}</h3>
          <p className="mt-2 text-sm whitespace-pre-wrap text-slate-600">{patient.notes || t("details.noNotes")}</p>
        </section>
      </div>
      <PatientHistory />
      <EditPatientPopup patient={editing ? patient : null} onClose={() => setEditing(false)} />
    </div>
  );
}
