import axios from "axios";
import apiClient from "@/lib/apiClient";
import { patientErrorKey } from "./patientsApi";
import type { PatientAllergy, PatientAllergyDto } from "./patientAllergiesTypes";

const allergyEndpoint = "/api/PatientAllergy";

export async function getPatientAllergies(patientId: number, signal?: AbortSignal): Promise<PatientAllergy[]> {
  const { data } = await apiClient.get<PatientAllergy[]>(`${allergyEndpoint}/patient/${patientId}`, { signal });
  return data.filter((allergy) => allergy.patientId === patientId);
}

export async function getPatientAllergy(patientId: number, id: number, signal?: AbortSignal): Promise<PatientAllergy> {
  const { data } = await apiClient.get<PatientAllergy>(`${allergyEndpoint}/${id}`, { signal });
  if (data.patientId !== patientId || data.patientAllergyId !== id) throw new Error("Unexpected allergy record");
  return data;
}

export async function createPatientAllergy(dto: PatientAllergyDto): Promise<PatientAllergy> {
  return (await apiClient.post<PatientAllergy>(allergyEndpoint, dto)).data;
}

export async function updatePatientAllergy(id: number, dto: PatientAllergyDto): Promise<PatientAllergy> {
  return (await apiClient.put<PatientAllergy>(`${allergyEndpoint}/${id}`, dto)).data;
}

export async function deletePatientAllergy(id: number): Promise<void> {
  try {
    await apiClient.delete(`${allergyEndpoint}/${id}`);
  } catch (error) {
    if (!axios.isAxiosError(error) || error.response?.status !== 405) throw error;
    // The current controller binds the DELETE id from the query string.
    await apiClient.delete(allergyEndpoint, { params: { id } });
  }
}

export function patientAllergyErrorKey(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 409) return "allergies.errors.duplicate";
    if (error.response?.status === 404) return "allergies.errors.notFound";
  }
  return patientErrorKey(error);
}
