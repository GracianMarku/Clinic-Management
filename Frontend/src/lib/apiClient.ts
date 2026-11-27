import axios from "axios";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

let apiSession: { token: string; expiresAt: number } | undefined;

export function setApiSession(token: string, expiresAt: string) {
  apiSession = { token, expiresAt: Date.parse(expiresAt) };
}

export function clearApiSession() {
  apiSession = undefined;
}

export function apiSessionExpiry(): number {
  return apiSession?.token && apiSession.expiresAt > Date.now() ? apiSession.expiresAt : 0;
}

apiClient.interceptors.request.use((config) => {
  if (apiSession && apiSessionExpiry() && config.url?.startsWith("/api/") && config.baseURL === apiClient.defaults.baseURL) {
    config.headers.set("Authorization", `Bearer ${apiSession.token}`);
  }
  return config;
});

export default apiClient;
