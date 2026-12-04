import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { usePatientAccount } from "../hooks/usePatientAccount";
import CreatePatientAccountPopup from "../popups/CreatePatientAccountPopup";

export default function PatientAccount({ patientId }: { patientId: number }) {
  const { t } = useTranslation("patients");
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<"created" | "duplicatePatient">();
  const { status, createAccount, refresh } = usePatientAccount(patientId);
  const account = status.isSuccess ? status.data : undefined;

  return (
    <section aria-labelledby="patient-account-heading" className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 id="patient-account-heading" className="text-base font-semibold">{t("account.title")}</h2>
      <dl className="grid gap-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-slate-500">{t("account.status")}</dt>
          <dd className="mt-1.5 text-sm font-medium text-slate-800">
            {status.isPending ? <span role="status">{t("account.loading")}</span>
              : status.isError ? <span role="alert" className="text-destructive">{t("account.statusUnavailable")}</span>
              : t(account?.exists ? "account.linked" : "account.unlinked")}
          </dd>
        </div>
        {account?.exists && (
          <>
            <div className="min-w-0">
              <dt className="text-xs text-slate-500">{t("account.email")}</dt>
              <dd className="mt-1.5 break-words text-sm font-medium text-slate-800">{account.email || t("account.emailUnavailable")}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t("account.role")}</dt>
              <dd className="mt-1.5 text-sm font-medium text-slate-800">{t("layout:roles.Patient")}</dd>
            </div>
          </>
        )}
      </dl>
      {status.isError && <Button variant="outline" onClick={() => void refresh()}>{t("actions.retry")}</Button>}
      {notice === "created" && <p role="status" className="rounded-lg bg-teal-50 p-3 text-sm text-teal-800">{t("account.created")}</p>}
      {notice === "duplicatePatient" && <p role="status" className="text-sm text-slate-600">{t("account.duplicatePatient")}</p>}
      {account?.exists === false && !status.isFetching && (
        <Button variant="outline" size="lg" onClick={() => setOpen(true)}>{t("account.action")}</Button>
      )}
      {open && (
        <CreatePatientAccountPopup
          createAccount={createAccount}
          onClose={() => setOpen(false)}
          onCreated={() => setNotice("created")}
          onExistingAccount={() => { setNotice("duplicatePatient"); void refresh(); }}
        />
      )}
    </section>
  );
}
