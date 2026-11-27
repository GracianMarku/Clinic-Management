import { createContext, useContext } from "react";
import type { CreatePatientDto, Patient, UpdatePatientDto } from "../sdk/patientsTypes";

export const patientsQueryKey = ["patients", "list"] as const;

interface PatientsState {
  patients: Patient[];
  isLoading: boolean;
  error: string | null;
  notice: string | null;
  refreshPatients: () => Promise<void>;
  getPatient: (id: number, signal?: AbortSignal) => Promise<Patient>;
  createPatient: (dto: CreatePatientDto) => Promise<Patient>;
  updatePatient: (id: number, dto: UpdatePatientDto) => Promise<Patient>;
  deletePatient: (id: number) => Promise<void>;
}

export const PatientsContext = createContext<PatientsState | null>(null);

export function usePatients(): PatientsState {
  const context = useContext(PatientsContext);

  if (!context) {
    throw new Error(
      "usePatients must be used inside PatientsProvider"
    );
  }

  return context;
}
