import apiClient, { loginPath } from "@/lib/apiClient";
import { startAuthSession } from "../authSession";
import type { LoginRequest, AuthResponse, CreatePatientAccountRequest, PatientAccount, PatientAccountStatus } from "./authTypes";

export async function createPatientAccount(data: CreatePatientAccountRequest, signal?: AbortSignal) {
  return (await apiClient.post<PatientAccount>("/api/Auth/patient-accounts", data, { signal })).data;
}

export async function getPatientAccountStatus(patientId: number, signal?: AbortSignal): Promise<PatientAccountStatus> {
  const { data } = await apiClient.get<PatientAccountStatus>(`/api/Auth/patient-accounts/${patientId}`, { signal });
  if (typeof data?.exists !== "boolean" || (data.email !== null && typeof data.email !== "string")) {
    throw new Error("Invalid patient account status response");
  }
  return data;
}

export async function login(data: LoginRequest) {
  const response = await apiClient.post<AuthResponse>(loginPath, data);
  return startAuthSession(response.data);
}
