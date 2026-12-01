export interface CreatePrescriptionDto {
  visitId: number;
  date: string;
  notes: string | null;
}

export type UpdatePrescriptionDto = CreatePrescriptionDto;

export interface Prescription extends CreatePrescriptionDto {
  prescriptionId: number;
  releasedAt: string | null;
  releasedByUserId: string | null;
}
