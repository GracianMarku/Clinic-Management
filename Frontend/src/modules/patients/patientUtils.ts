import type { Gender, Patient, PatientFormValues } from "./types";

export function localDateString(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function filterPatients(patients: Patient[], search: string, gender: Gender | "") {
  const query = search.trim().toLocaleLowerCase();
  const phoneQuery = query.replace(/[\s()+-]/g, "");
  return patients.filter((patient) => {
    const matchesSearch = !query || [`${patient.firstName} ${patient.lastName}`, patient.email ?? "", patient.phone]
      .some((value) => value.toLocaleLowerCase().includes(query))
      || (phoneQuery.length > 0 && patient.phone.replace(/[\s()+-]/g, "").includes(phoneQuery));
    return matchesSearch && (!gender || patient.gender === gender);
  });
}

export interface FieldError { key: string; max?: number }
export type PatientFormErrors = Partial<Record<keyof PatientFormValues, FieldError>>;

export function validatePatient(values: PatientFormValues, mode: "create" | "edit", today = localDateString()): PatientFormErrors {
  const errors: PatientFormErrors = {};
  for (const field of ["firstName", "lastName"] as const) {
    if (!values[field].trim()) errors[field] = { key: "validation.required" };
    else if (values[field].length > 100) errors[field] = { key: "validation.maxLength", max: 100 };
  }
  if (!values.dateOfBirth) errors.dateOfBirth = { key: "validation.required" };
  else {
    const parsed = new Date(`${values.dateOfBirth}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.dateOfBirth) || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== values.dateOfBirth || values.dateOfBirth >= today) {
      errors.dateOfBirth = { key: "validation.pastDate" };
    }
  }
  if (values.gender !== "male" && values.gender !== "female") errors.gender = { key: "validation.required" };
  // Phone is non-nullable in both DTOs. FluentValidation adds different maximum lengths.
  if (!values.phone.trim()) errors.phone = { key: "validation.required" };
  else if (values.phone.length > (mode === "create" ? 30 : 20)) errors.phone = { key: "validation.maxLength", max: mode === "create" ? 30 : 20 };
  if (mode === "edit" && values.address.length > 300) errors.address = { key: "validation.maxLength", max: 300 };
  if (mode === "create" && values.notes.length > 500) errors.notes = { key: "validation.maxLength", max: 500 };
  return errors;
}
