import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import AppointmentPopupFrame from "../../appointments/popups/AppointmentPopupFrame";
import { useUpdateUser } from "../hooks/useUsers";
import { userMutationError } from "../sdk/userErrors";
import { staffRoles } from "@/modules/auth/permissions";
import type { User } from "../sdk/usersTypes";

const fieldClass = "w-full rounded-lg border border-input px-3 py-2 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 aria-invalid:border-destructive";

export default function EditUserPopup({ user, onClose, onSaved }: {
  user: User;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation("users");
  const patientAccount = user.roles.includes("Patient");
  const roleOptions = patientAccount ? ["Patient"] as const : staffRoles;
  const id = useId();
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.roles.length === 1 ? user.roles[0] : "");
  const [nameError, setNameError] = useState(false);
  const submitting = useRef(false);
  const update = useUpdateUser(user.id);
  const error = update.isError ? userMutationError(update.error, "errors.update") : null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    update.reset();
    const name = fullName.trim();
    setNameError(!name);
    const selectedRole = roleOptions.find((value) => value === role);
    if (!name || !selectedRole) return;

    submitting.current = true;
    update.mutate({ fullName: name, email: email.trim(), role: selectedRole }, {
      onSuccess: onSaved,
      onSettled: () => { submitting.current = false; },
    });
  }

  return (
    <AppointmentPopupFrame open onClose={onClose} busy={update.isPending} title={t("edit.title")} description={t("edit.description")}>
      <form className="space-y-5" onSubmit={submit} aria-busy={update.isPending}>
        <fieldset disabled={update.isPending} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor={`${id}-name`} className="text-sm font-medium">{t("fields.fullName")}</label>
            <input
              id={`${id}-name`}
              type="text"
              required
              value={fullName}
              onChange={(event) => { setFullName(event.target.value); setNameError(false); }}
              aria-invalid={nameError}
              aria-describedby={nameError ? `${id}-name-error` : undefined}
              className={fieldClass}
            />
            {nameError && <p id={`${id}-name-error`} role="alert" className="text-sm text-destructive">{t("validation.fullNameRequired")}</p>}
          </div>
          <div className="space-y-2">
            <label htmlFor={`${id}-email`} className="text-sm font-medium">{t("fields.email")}</label>
            <input id={`${id}-email`} type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} />
          </div>
          <div className="space-y-2">
            <label htmlFor={`${id}-role`} className="text-sm font-medium">{t("fields.role")}</label>
            <select
              id={`${id}-role`}
              disabled={patientAccount}
              required
              value={roleOptions.some((value) => value === role) ? role : ""}
              onChange={(event) => setRole(event.target.value)}
              aria-describedby={user.roles.length > 1 ? `${id}-role-hint` : undefined}
              className={fieldClass}
            >
              <option value="">{t("edit.selectRole")}</option>
              {roleOptions.map((value) => <option key={value} value={value}>{t(`roles.${value}`)}</option>)}
            </select>
            {user.roles.length > 1 && <p id={`${id}-role-hint`} className="text-sm text-slate-500">{t("edit.multipleRoles")}</p>}
          </div>
        </fieldset>

        {error && <p role="alert" className="text-sm text-destructive">{t(error.key)} {error.detail}</p>}
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="outline" disabled={update.isPending} onClick={onClose}>{t("actions.cancel")}</Button>
          <Button type="submit" disabled={update.isPending}>{t(update.isPending ? "actions.saving" : "actions.save")}</Button>
        </div>
      </form>
    </AppointmentPopupFrame>
  );
}
