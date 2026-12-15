import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useEffect, useState } from "react";
import { Tabs } from "@base-ui/react/tabs";
import { ArrowLeft, Pencil, Trash2, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import DeletePatientPopup from "../popups/DeletePatientPopup";
import { patientErrorKey } from "../sdk/patientsApi";
import type { Patient } from "../sdk/patientsTypes";
import PatientAccount from "../components/PatientAccount";
import PatientAllergies from "../components/PatientAllergies";
import PatientHistory from "../components/PatientHistory";
import PatientSummary from "../components/PatientSummary";
import { usePatients } from "../hooks/usePatients";
import EditPatientPopup from "../popups/EditPatientPopup";

export default function PatientDetailsPage() {
  const { id } = useParams();
  const patientId = id && /^[1-9]\d*$/.test(id) ? Number(id) : NaN;
  const { t } = useTranslation("patients");
  if (!Number.isSafeInteger(patientId) || patientId > 2147483647) {
    return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-semibold">{t("errors.invalidId")}</h1>
      <Link to="/patients" className="text-primary underline">{t("actions.back")}</Link>
    </section>;
  }
  return <PatientDetails key={patientId} patientId={patientId} />;
}

function PatientDetails({ patientId }: { patientId: number }) {
  const can = usePermissions();
  const { getPatient, notice } = usePatients();
  const { t, i18n } = useTranslation("patients");
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void getPatient(patientId, controller.signal).then((data) => {
      if (!controller.signal.aborted) setPatient(data);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(patientErrorKey(err));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [patientId, getPatient, attempt]);
  const backButton = <Button variant="outline" size="lg" nativeButton={false} render={<Link to="/patients" />}><ArrowLeft aria-hidden="true" />{t("actions.back")}</Button>;

  if (loading) return <div className="space-y-4">{backButton}<p role="status">{t("loading")}</p></div>;
  if (error || !patient) return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-semibold">{t(error === "errors.notFound" ? "notFound.title" : "errors.details")}</h1>
      <p role="alert" className="text-sm text-destructive">{t(error ?? "errors.request")}</p>
      <div className="flex flex-wrap gap-2">{backButton}
        <Button variant="outline" onClick={() => { setError(null); setLoading(true); setAttempt((value) => value + 1); }}>{t("actions.retry")}</Button>
      </div>
    </section>
  );

  const dates = new Intl.DateTimeFormat(i18n.resolvedLanguage, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const personal = [
    { key: "name", value: `${patient.firstName} ${patient.lastName}` },
    { key: "dateOfBirth", value: patient.dateOfBirth ? dates.format(new Date(`${patient.dateOfBirth.slice(0, 10)}T00:00:00Z`)) : null },
    { key: "gender", value: patient.gender ? t(`gender.${patient.gender.toLowerCase()}`) : null },
    { key: "phone", value: patient.phone },
    { key: "address", value: patient.address },
  ];
  const tabClass = "rounded-t-lg border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-slate-600 outline-none hover:text-teal-800 focus-visible:ring-2 focus-visible:ring-primary/40 data-active:border-teal-700 data-active:text-teal-800";
  const canCreateAccount = can("patients.accounts.create");

  return (
    <div className="space-y-6">
      <div>{backButton}</div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-teal-100 bg-teal-50 text-teal-700"><UserRound className="size-6" aria-hidden="true" /></span>
          <div className="min-w-0"><h1 className="break-words text-2xl font-semibold tracking-tight">{patient.firstName} {patient.lastName}</h1><p className="mt-1 text-sm text-slate-500">{t("fields.id")}: {patient.patientId}</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          {can("patients.update") && <Button size="lg" onClick={() => setEditing(true)}><Pencil aria-hidden="true" />{t("actions.edit")}</Button>}
          {can("patients.delete") && <Button size="lg" variant="outline" onClick={() => setDeleting(true)}><Trash2 aria-hidden="true" />{t("actions.delete")}</Button>}
        </div>
      </div>
      {notice && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">{t(notice)}</p>}
      <Tabs.Root defaultValue="overview" className="space-y-6">
        <Tabs.List aria-label={t("aiSummary.tabsLabel")} className="flex flex-wrap gap-2 border-b border-slate-200">
          <Tabs.Tab value="overview" className={tabClass}>{t("aiSummary.overviewTab")}</Tabs.Tab>
          {can("allergies.access") && <Tabs.Tab value="allergies" className={tabClass}>{t("details.allergies")}</Tabs.Tab>}
          {can("aiSummary.access") && <Tabs.Tab value="ai-summary" className={tabClass}>{t("aiSummary.tab")}</Tabs.Tab>}
          {canCreateAccount && <Tabs.Tab value="account" className={tabClass}>{t("account.tab")}</Tabs.Tab>}
        </Tabs.List>
        <Tabs.Panel value="overview" className="space-y-6">
          <div className={can("patients.notes.read") ? "grid items-start gap-6 xl:grid-cols-2" : undefined}>
            <section aria-labelledby="personal-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="personal-heading" className="text-base font-semibold">{t("details.personal")}</h2>
              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                {personal.map(({ key, value }) => <div key={key} className="min-w-0"><dt className="text-xs text-slate-500">{t(`fields.${key}`)}</dt><dd className="mt-1.5 break-words text-sm font-medium text-slate-800">{value || t("notProvided")}</dd></div>)}
              </dl>
            </section>
            {can("patients.notes.read") && <section aria-labelledby="medical-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 id="medical-heading" className="text-base font-semibold">{t("details.medical")}</h2>
              <h3 className="mt-5 text-xs font-medium text-slate-500">{t("fields.notes")}</h3>
              <p className="mt-2 text-sm whitespace-pre-wrap text-slate-600">{patient.notes || t("details.noNotes")}</p>
            </section>}
          </div>
          {can("visits.read") && <PatientHistory />}
        </Tabs.Panel>
        {can("allergies.read") && <Tabs.Panel value="allergies"><PatientAllergies patientId={patientId} /></Tabs.Panel>}
        {can("aiSummary.generate") && <Tabs.Panel value="ai-summary" keepMounted><PatientSummary patientId={patientId} /></Tabs.Panel>}
        {canCreateAccount && <Tabs.Panel value="account" keepMounted><PatientAccount patientId={patient.patientId} /></Tabs.Panel>}
      </Tabs.Root>
      {can("patients.delete") && deleting && <DeletePatientPopup patient={patient} onClose={() => setDeleting(false)} onDeleted={() => navigate("/patients", { replace: true })} />}
      {can("patients.update") && <EditPatientPopup onUpdated={setPatient} patient={editing ? patient : null} onClose={() => setEditing(false)} />}
    </div>
  );
}
