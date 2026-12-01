import { isAxiosError } from "axios";

interface ErrorResponse {
  message?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

export function userMutationError(error: unknown, fallback: "errors.update" | "errors.delete") {
  const response = isAxiosError<ErrorResponse>(error) ? error.response : undefined;
  const message = response?.data?.message ?? response?.data?.detail;
  if (typeof message === "string") {
    if (response?.status === 409 && message === "Resolve this doctor's active appointments and draft visits first.") {
      return { key: "errors.activeDoctorAssignments" };
    }
    if (/last administrator/i.test(message)) {
      return { key: fallback === "errors.delete" ? "errors.lastAdminDelete" : "errors.lastAdminRole" };
    }
    if (/email already exists/i.test(message)) return { key: "errors.duplicateEmail" };
  }
  if (response?.status === 404) return { key: "errors.userNotFound" };
  if (response?.status === 403) return { key: "errors.forbidden" };
  if (response?.status === 400 || response?.status === 422) {
    const details = Object.values(response.data?.errors ?? {}).flat().filter((value) => typeof value === "string");
    return { key: "errors.validation", detail: details.join(" ") || (typeof message === "string" ? message : undefined) };
  }
  if (response?.status === 409 && typeof message === "string") return { key: fallback, detail: message };
  return { key: fallback };
}
