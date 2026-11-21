import apiClient, { setApiSession } from "@/lib/apiClient";
import type { LoginRequest, AuthResponse } from "./authTypes";

export async function login(data: LoginRequest): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>("/api/Auth/login", data);
  setApiSession(response.data.token, response.data.expiresAt);
  return response.data;
}
