import { createContext, useContext } from "react";
import type { Patient, PatientFormValues } from "../types";

interface PatientsState {
  patients: Patient[];
  createPatient: (values: PatientFormValues) => void;
  updatePatient: (id: string, values: PatientFormValues) => void;
}
export const PatientsContext = createContext<PatientsState | null>(null);

export function usePatients() {
  const context = useContext(PatientsContext);
  if (!context) throw new Error("usePatients must be used inside PatientsProvider");
  return context;
}
