export const visitStatuses = ["Draft", "Completed"] as const;
export type VisitStatus = (typeof visitStatuses)[number];

export interface UpdateVisitDto {
  patientId: number;
  doctorId: string;
  appointmentId: number | null;
  visitDate: string;
  status: VisitStatus;
  complaint: string | null;
  anamnesis: string | null;
  physicalExam: string | null;
  diagnosis: string | null;
  treatmentPlan: string | null;
  temperature: number | null;
  bloodPressure: string | null;
  heartRate: number | null;
  spO2: number | null;
}

export type CreateVisitDto = Omit<UpdateVisitDto, "patientId" | "doctorId" | "appointmentId"> & (
  { appointmentId: number; patientId?: never; doctorId?: never } |
  { appointmentId?: null; patientId: number; doctorId?: string }
);
export interface Visit extends UpdateVisitDto { visitId: number }

export interface VisitDocument {
  documentId: number;
  visitId: number;
  uploadedAt: string;
  type: string;
  description: string | null;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}
