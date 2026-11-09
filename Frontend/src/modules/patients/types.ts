// UI-only types. Email and registeredAt are demo metadata, absent from Patient DTOs.
export type Gender = "male" | "female";
export interface PatientFormValues {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender | "";
  phone: string;
  address: string;
  notes: string;
}
export interface Patient extends Omit<PatientFormValues, "gender"> {
  id: string;
  gender: Gender;
  email?: string;
  registeredAt: string;
  allergies: { allergen: string; reaction?: string; severity?: string }[];
}
