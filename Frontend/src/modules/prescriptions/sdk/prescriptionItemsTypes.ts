export interface CreatePrescriptionItemDto {
  prescriptionId: number;
  medicationName: string;
  dose: string;
  frequency: string;
  duration: string;
  instructions: string | null;
}

export type UpdatePrescriptionItemDto = CreatePrescriptionItemDto;

export interface PrescriptionItem extends CreatePrescriptionItemDto {
  prescriptionItemId: number;
}
