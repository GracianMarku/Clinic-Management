import axios from "axios";
import apiClient from "@/lib/apiClient";
import type { CreatePatientDto, Patient, PatientSummaryRequest, PatientSummaryResponse, UpdatePatientDto } from "./patientsTypes";

export async function getPatients(signal?: AbortSignal): Promise<Patient[]> {
  return (await apiClient.get<Patient[]>("/api/Patient", { signal })).data;
}

export async function getPatient(id: number, signal?: AbortSignal): Promise<Patient> {
  return (await apiClient.get<Patient>(`/api/Patient/${id}`, { signal })).data;
}

export async function createPatient(dto: CreatePatientDto): Promise<Patient> {
  return (await apiClient.post<Patient>("/api/Patient", dto)).data;
}

export async function updatePatient(id: number, dto: UpdatePatientDto): Promise<Patient> {
  return (await apiClient.put<Patient>(`/api/Patient/${id}`, dto)).data;
}

export async function deletePatient(id: number): Promise<void> {
  await apiClient.delete<void>(`/api/Patient/${id}`);
}

export async function generatePatientSummary(id: number, dto: PatientSummaryRequest, signal: AbortSignal): Promise<PatientSummaryResponse> {
  const { data } = await apiClient.post<PatientSummaryResponse>(`/api/patients/${id}/ai-summary`, dto, { signal, timeout: 60_000 });
  if (data.patientId !== id || typeof data.summary !== "string" || !data.summary.trim() || !Number.isFinite(Date.parse(data.generatedAt))) {
    throw new Error("Invalid summary response");
  }
  return data;
}

// Translate known failures without exposing raw server exceptions or request data.
export function patientErrorKey(error: unknown): string {
  if (!axios.isAxiosError(error)) return "errors.request";
  if (!error.response) return "errors.network";
  switch (error.response.status) {
    case 400: return "errors.validation";
    case 401: return "errors.unauthorized";
    case 403: return "errors.forbidden";
    case 404: return "errors.notFound";
    case 409: return "errors.conflict";
    default: return "errors.request";
  }
}
