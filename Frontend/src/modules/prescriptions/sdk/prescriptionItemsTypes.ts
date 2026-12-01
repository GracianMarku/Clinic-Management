export interface PrescriptionMedicationInput {
  medicationName: string;
  dose: string;
  frequency: string;
  duration: string;
  instructions: string | null;
}

export interface CreatePrescriptionItemDto extends PrescriptionMedicationInput {
  prescriptionId: number;
}

export type UpdatePrescriptionItemDto = CreatePrescriptionItemDto;

export interface PrescriptionItem extends CreatePrescriptionItemDto {
  prescriptionItemId: number;
}
