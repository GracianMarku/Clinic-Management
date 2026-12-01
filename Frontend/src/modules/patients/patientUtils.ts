
import { Gender } from "./sdk/patientsTypes";
import type { Patient } from "./sdk/patientsTypes";
import type { PatientFormValues } from "./types";

// Returns today's date in YYYY-MM-DD format
export function localDateString(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function registrationTime(createdAt: Patient["createdAt"]): number {
  if (!createdAt) return -Infinity;
  const time = Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(createdAt) ? createdAt : `${createdAt}Z`);
  return Number.isFinite(time) ? time : -Infinity;
}

// Filters the full patient list and orders the results before pagination.
export function filterPatients(
  patients: Patient[],
  search: string,
  gender: Gender | ""
): Patient[] {
  const query = search.trim().toLocaleLowerCase();
  const phoneQuery = query.replace(/[\s()+-]/g, "");

  return patients.filter((patient) => {
    const matchesSearch =
      !query ||
      [
        `${patient.firstName} ${patient.lastName}`,
        patient.phone,
      ].some((value) =>
        value.toLocaleLowerCase().includes(query)
      ) ||
      (phoneQuery.length > 0 &&
        patient.phone
          .replace(/[\s()+-]/g, "")
          .includes(phoneQuery));

    return matchesSearch && (!gender || patient.gender === gender);
  }).sort((a, b) => registrationTime(b.createdAt) - registrationTime(a.createdAt) || b.patientId - a.patientId);
}

// Validation error structure
export interface FieldError {
  key: string;
  max?: number;
}

export type PatientFormErrors = Partial<
  Record<keyof PatientFormValues, FieldError>
>;

// Validates patient form before creating or updating
export function validatePatient(
  values: PatientFormValues,
  mode: "create" | "edit",
  today = localDateString()
): PatientFormErrors {
  const errors: PatientFormErrors = {};

  // First name and last name
  for (const field of ["firstName", "lastName"] as const) {
    if (!values[field].trim()) {
      errors[field] = { key: "validation.required" };
    } else if (values[field].length > 100) {
      errors[field] = {
        key: "validation.maxLength",
        max: 100,
      };
    }
  }

  // Date of birth
  if (!values.dateOfBirth) {
    errors.dateOfBirth = { key: "validation.required" };
  } else {
    const parsed = new Date(`${values.dateOfBirth}T00:00:00Z`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(values.dateOfBirth) ||
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== values.dateOfBirth ||
      values.dateOfBirth >= today
    ) {
      errors.dateOfBirth = { key: "validation.pastDate" };
    }
  }

  // Gender
  if (values.gender !== Gender.Male && values.gender !== Gender.Female) {
    errors.gender = { key: "validation.required" };
  }

  // Phone
  const maxPhoneLength = mode === "create" ? 30 : 20;
  if (values.phone.trim() && values.phone.length > maxPhoneLength) {
    errors.phone = { key: "validation.maxLength", max: maxPhoneLength };
  }

  // Address
  if (mode === "edit" && values.address.length > 300) {
    errors.address = {
      key: "validation.maxLength",
      max: 300,
    };
  }

  // Notes
  if (mode === "create" && values.notes.length > 500) {
    errors.notes = {
      key: "validation.maxLength",
      max: 500,
    };
  }

  return errors;
}
