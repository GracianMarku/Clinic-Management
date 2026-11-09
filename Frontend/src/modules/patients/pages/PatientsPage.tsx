import { useState } from "react";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import DemoNotice from "../components/DemoNotice";
import PatientFilters from "../components/PatientFilters";
import PatientsOverview from "../components/PatientsOverview";
import PatientsTable from "../components/PatientsTable";
import { usePatients } from "../hooks/usePatients";
import { filterPatients } from "../patientUtils";
import CreatePatientPopup from "../popups/CreatePatientPopup";
import EditPatientPopup from "../popups/EditPatientPopup";
import type { Gender, Patient } from "../types";

const pageSize = 6;

export default function PatientsPage() {
  const { t } = useTranslation("patients");
  const { patients } = usePatients();
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const filtered = filterPatients(patients, search, gender);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));

  function clearFilters() {
    setSearch(""); setGender(""); setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t("title")}</h1><p className="mt-2 text-sm text-slate-500">{t("subtitle")}</p></div>
        <Button size="lg" onClick={() => setCreating(true)}><Plus aria-hidden="true" />{t("actions.add")}</Button>
      </div>
      <DemoNotice />
      <PatientsOverview patients={patients} />
      <section aria-label={t("table.label")} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <PatientFilters search={search} gender={gender} onSearch={(value) => { setSearch(value); setPage(1); }} onGender={(value) => { setGender(value); setPage(1); }} onClear={clearFilters} />
        <PatientsTable patients={filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)} total={filtered.length} page={currentPage} pageSize={pageSize} onPage={setPage} onEdit={setEditing} onClear={clearFilters} filtered={!!(search || gender)} />
      </section>
      <CreatePatientPopup open={creating} onOpenChange={setCreating} />
      <EditPatientPopup patient={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
