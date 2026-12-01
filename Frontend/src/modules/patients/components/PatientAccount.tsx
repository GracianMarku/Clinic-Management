import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import CreatePatientAccountPopup from "../popups/CreatePatientAccountPopup";

type AccountState = { kind: "unknown" } | { kind: "existing" } | { kind: "created"; email: string };

export default function PatientAccount({ patientId }: { patientId: number }) {
  const { t } = useTranslation("patients");
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState<AccountState>({ kind: "unknown" });

  return (
    <section aria-labelledby="patient-account-heading" className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 id="patient-account-heading" className="text-base font-semibold">{t("account.title")}</h2>
      <dl className="grid gap-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-slate-500">{t("account.status")}</dt>
          <dd className="mt-1.5 text-sm font-medium text-slate-800">
            {t(account.kind === "unknown" ? "account.statusUnavailable" : "account.linked")}
          </dd>
        </div>
        {account.kind !== "unknown" && (
          <div className="min-w-0">
            <dt className="text-xs text-slate-500">{t("account.email")}</dt>
            <dd className="mt-1.5 break-words text-sm font-medium text-slate-800">
              {account.kind === "created" ? account.email : t("account.emailUnavailable")}
            </dd>
          </div>
        )}
      </dl>
      {account.kind === "created" && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">{t("account.created")}</p>}
      {account.kind === "existing" && <p role="status" className="text-sm text-slate-600">{t("account.duplicatePatient")}</p>}
      {account.kind === "unknown" && (
        <Button variant="outline" size="lg" onClick={() => setOpen(true)}>{t("account.action")}</Button>
      )}
      {open && (
        <CreatePatientAccountPopup
          patientId={patientId}
          onClose={() => setOpen(false)}
          onCreated={(email) => setAccount({ kind: "created", email })}
          onExistingAccount={() => setAccount({ kind: "existing" })}
        />
      )}
    </section>
  );
}
