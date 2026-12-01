import apiClient, { loginPath } from "@/lib/apiClient";
import { startAuthSession } from "../authSession";
import type { LoginRequest, AuthResponse } from "./authTypes";

export interface CreatePatientAccountRequest extends LoginRequest {
  patientId: number;
}

export async function createPatientAccount(data: CreatePatientAccountRequest, signal?: AbortSignal) {
  return (await apiClient.post<{ userId: string; patientId: number; email: string }>("/api/Auth/patient-accounts", data, { signal })).data;
}

export async function login(data: LoginRequest) {
  const response = await apiClient.post<AuthResponse>(loginPath, data);
  return startAuthSession(response.data);
}
