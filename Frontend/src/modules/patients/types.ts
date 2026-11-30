import type { Gender } from "./sdk/patientsTypes";

export interface PatientFormValues {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender | "";
  phone: string;
  address: string;
  notes: string;
}
