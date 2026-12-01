import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { createPatientAccount } from "@/modules/auth/sdk/authApi";
import { patientErrorKey } from "../sdk/patientsApi";
import PatientPopupFrame from "./PatientPopupFrame";

const fields = ["email", "password", "confirmPassword"] as const;
type AccountField = (typeof fields)[number];
const control = "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-teal-700 aria-invalid:border-destructive";

function accountError(error: unknown) {
  if (axios.isAxiosError<{ message?: unknown }>(error)) {
    const status = error.response?.status;
    if (status === 400) return "account.validation";
    if (status === 409) {
      const message = error.response?.data?.message;
      if (message === "A completed visit is required to provision a patient account.") return "account.ineligible";
      if (message === "This patient already has an account.") return "account.duplicatePatient";
      if (message === "A user with this email already exists.") return "account.duplicateEmail";
      return "account.conflict";
    }
  }
  return patientErrorKey(error);
}

export default function CreatePatientAccountPopup({ patientId, onClose, onCreated, onExistingAccount }: {
  patientId: number;
  onClose: () => void;
  onCreated: (email: string) => void;
  onExistingAccount: () => void;
}) {
  const { t } = useTranslation("patients");
  const id = useId();
  const pending = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [fieldError, setFieldError] = useState<{ field: AccountField; key: string }>();
  useEffect(() => () => pending.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const emailInput = form.elements.namedItem("email") as HTMLInputElement;
    const email = emailInput.value.trim();
    const password = String(values.get("password") ?? "");
    const confirmation = String(values.get("confirmPassword") ?? "");
    setError(undefined);
    setFieldError(undefined);

    function invalidate(field: AccountField, key: string) {
      setFieldError({ field, key });
      document.getElementById(`${id}-${field}`)?.focus();
    }

    if (!emailInput.validity.valid || email.length > 256) {
      invalidate("email", "account.invalidEmail");
      return;
    }
    if (password.length < 6 || !/[0-9]/.test(password)) {
      invalidate("password", "account.passwordRequirements");
      return;
    }
    if (confirmation !== password) {
      invalidate("confirmPassword", "account.passwordMismatch");
      return;
    }

    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    try {
      const account = await createPatientAccount({ patientId, email, password }, request.signal);
      if (request.signal.aborted) return;
      onCreated(account.email);
      onClose();
    } catch (failure) {
      if (request.signal.aborted) return;
      const key = accountError(failure);
      if (key === "account.duplicatePatient") {
        onExistingAccount();
        onClose();
      } else {
        setError(key);
      }
    } finally {
      pending.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }

  return <PatientPopupFrame open onOpenChange={(open) => { if (!open && !pending.current) onClose(); }}
    title={t("account.action")} description={t("account.description")}>
    <form onSubmit={(event) => void submit(event)} noValidate aria-busy={busy} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        {fields.map((field) => {
          const fieldId = `${id}-${field}`;
          const isEmail = field === "email";
          const invalid = fieldError?.field === field;
          const descriptionId = field === "password" ? `${fieldId}-hint` : invalid ? `${fieldId}-error` : undefined;

          return (
            <div key={field}>
              <label htmlFor={fieldId} className="block text-sm font-medium">{t(`account.${field}`)}</label>
              <input
                id={fieldId}
                name={field}
                type={isEmail ? "email" : "password"}
                required
                maxLength={isEmail ? 256 : undefined}
                autoComplete={isEmail ? "off" : "new-password"}
                aria-invalid={invalid}
                aria-describedby={descriptionId}
                className={control}
                onChange={() => {
                  if (invalid || (field === "password" && fieldError?.field === "confirmPassword")) setFieldError(undefined);
                  if (error) setError(undefined);
                }}
              />
              {field === "password" ? (
                <p id={descriptionId} role={invalid ? "alert" : undefined} className={`mt-1 text-xs ${invalid ? "text-destructive" : "text-slate-500"}`}>
                  {t("account.passwordRequirements")}
                </p>
              ) : invalid && (
                <p id={descriptionId} role="alert" className="mt-1 text-xs text-destructive">{t(fieldError.key)}</p>
              )}
            </div>
          );
        })}
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{t(error)}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onClose}>{t("actions.cancel")}</Button>
        <Button type="submit" disabled={busy}>{t(busy ? "actions.saving" : "account.action")}</Button>
      </div>
    </form>
  </PatientPopupFrame>;
}
