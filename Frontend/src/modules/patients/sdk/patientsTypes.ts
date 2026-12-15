
export const Gender = {
  Male: "Male",
  Female: "Female",
} as const;

export type Gender = (typeof Gender)[keyof typeof Gender];

export interface PatientSummaryRequest {
  fromDate: string | null;
  toDate: string | null;
  includeVisits: boolean;
  includePrescriptions: boolean;
  includeAllergies: boolean;
  includeAppointments: boolean;
  additionalInstructions: string | null;
}

export interface PatientSummaryResponse {
  patientId: number;
  summary: string;
  generatedAt: string;
}

export interface Patient {
  patientId: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  gender: Gender | null;
  phone: string;
  address: string | null;
  notes: string | null;
  createdAt: string | null;
}
export interface CreatePatientDto {
  firstName: string;
  lastName: string;
  dateOfBirth?: string | null;
  gender?: Gender | null;
  phone: string;
  address: string | null;
  notes: string | null;
}

// The backend Update DTO declares Address and Notes non-nullable.
export type UpdatePatientDto = Omit<CreatePatientDto, "address" | "notes"> & {
  address: string;
  notes: string;
};
