export const visitStatuses = ["Draft", "Completed"] as const;
export type VisitStatus = (typeof visitStatuses)[number];

export interface CreateVisitDto {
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

export type UpdateVisitDto = CreateVisitDto;
export interface Visit extends CreateVisitDto { visitId: number }

export interface VisitPrescription {
  prescriptionId: number;
  visitId: number;
  date: string;
  notes: string | null;
}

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
