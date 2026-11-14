
import { useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { UserRole } from "../sdk/usersTypes";
import axios from "axios"
import { createUser } from "../sdk/usersApi"

interface CreateUserPopupProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateUserPopup({
  open,
  onClose,
}: CreateUserPopupProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.Doctor);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (!open) return null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();

  if (isLoading) return;

  setIsLoading(true);
  setError("");
  setSuccess("");

  try {
    const response = await createUser({
      email,
      password,
      role,
    });

    setSuccess(response.message);

    setEmail("");
    setPassword("");
    setRole(UserRole.Doctor);

  } catch (err: unknown) {
    if (axios.isAxiosError(err)) {
      const message = err.response?.data?.message;

      setError(
        typeof message === "string"
          ? message
          : "Failed to create user."
      );
    } else {
      setError("An unexpected error occurred.");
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
            Add User
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-2 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="user-email" className="text-sm font-medium">
              Email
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
              Password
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
              Role
            </label>
            <select
              id="user-role"
              value={role}
              onChange={(event) =>
                setRole(event.target.value as UserRole)
              }
              className="w-full rounded-lg border p-3"
            >
              <option value={UserRole.Admin}>Admin</option>
              <option value={UserRole.Doctor}>Doctor</option>
              <option value={UserRole.Receptionist}>Receptionist</option>
            </select>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">
                {error}
            </p>
            )}

            {success && (
            <p role="status" className="text-sm text-teal-700">
                {success}
            </p>
            )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Cancel
            </button>

            <button
                type="submit"
                disabled={isLoading}
                className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                {isLoading ? "Creating..." : "Create User"}
                </button>
          </div>
        </form>
      </div>
    </div>
  );
}
