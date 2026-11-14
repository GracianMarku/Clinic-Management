
export const Gender = {
  Male: "Male",
  Female: "Female",
} as const;

export type Gender = (typeof Gender)[keyof typeof Gender];

export interface Patient {
  patientId: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  address: string | null;
  notes: string | null;
}
export interface CreatePatientDto {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  address: string | null;
  notes: string | null;
}

// The backend Update DTO declares Address and Notes non-nullable.
export type UpdatePatientDto = Omit<CreatePatientDto, "address" | "notes"> & {
  address: string;
  notes: string;
};
