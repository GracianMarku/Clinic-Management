
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { usersQueryKey } from "../hooks/useUsers";
import { createUser } from "../sdk/usersApi";
import { staffRoles, type StaffRole } from "@/modules/auth/permissions";

interface CreateUserPopupProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateUserPopup({
  open,
  onClose,
}: CreateUserPopupProps) {
  const { t } = useTranslation("users");
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("Doctor");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isLoading) return;
    setError("");
    setSuccess(false);

    const trimmedFullName = fullName.trim();
    if (!trimmedFullName) {
      setError(t("validation.fullNameRequired"));
      return;
    }

    setIsLoading(true);
    try {
      await createUser({ fullName: trimmedFullName, email, password, role });

      setSuccess(true);
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("Doctor");

      const filters = { queryKey: usersQueryKey, exact: true };
      // The initial request may have started before this user was registered.
      await queryClient.cancelQueries(filters);
      void queryClient.invalidateQueries(filters);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const message = err.response?.data?.message;
        setError(typeof message === "string" ? message : t("errors.create"));
      } else {
        setError(t("errors.unexpected"));
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-user-title"
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2
            id="create-user-title"
            className="text-xl font-semibold"
          >
            {t("actions.add")}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label={t("actions.close")}
            className="rounded-md p-2 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="user-full-name" className="text-sm font-medium">
              {t("fields.fullName")}
            </label>
            <input
              id="user-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="user-email" className="text-sm font-medium">
              {t("fields.email")}
            </label>
            <input
              id="user-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="user-password" className="text-sm font-medium">
              {t("fields.password")}
            </label>
            <input
              id="user-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border p-3"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="user-role" className="text-sm font-medium">
              {t("fields.role")}
            </label>
            <select
              id="user-role"
              value={role}
              onChange={(event) =>
                setRole(event.target.value as StaffRole)
              }
              className="w-full rounded-lg border p-3"
            >
              {staffRoles.map((value) => (
                <option key={value} value={value}>{t(`roles.${value}`)}</option>
              ))}
            </select>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
                {error}
            </p>
            )}

            {success && (
            <p role="status" className="text-sm text-teal-700">
                {t("success.created")}
            </p>
            )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              {t("actions.cancel")}
            </button>

            <button
                type="submit"
                disabled={isLoading}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                {t(isLoading ? "actions.creating" : "actions.create")}
                </button>
          </div>
        </form>
      </div>
    </div>
  );
}
