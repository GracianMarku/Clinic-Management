import type { PrescriptionMedicationInput } from "./prescriptionItemsTypes";

export interface UpdatePrescriptionDto {
  visitId: number;
  date: string;
  notes: string | null;
}

export interface CreatePrescriptionDto extends UpdatePrescriptionDto {
  items?: PrescriptionMedicationInput[];
}

export interface Prescription extends UpdatePrescriptionDto {
  prescriptionId: number;
  releasedAt: string | null;
  releasedByUserId: string | null;
}
