export interface PatientAllergy {
  patientAllergyId: number;
  patientId: number;
  allergen: string;
  reaction: string | null;
  severity: string | null;
  notes: string | null;
}

export interface PatientAllergyDto {
  patientId: number;
  allergen: string;
  reaction: string;
  severity: string;
  notes: string;
}
