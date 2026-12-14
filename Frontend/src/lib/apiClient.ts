import axios, { type AxiosRequestConfig } from "axios";
import { authRequestSignal, clearAuthSession, getAuthSession } from "@/modules/auth/authSession";

export const loginPath = "/api/Auth/login";

declare module "axios" {
  interface AxiosRequestConfig {
    anonymous?: boolean;
  }
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

function isProtectedRequest(config: AxiosRequestConfig) {
  const path = config.url?.split(/[?#]/, 1)[0].replace(/\/+$/, "").toLowerCase();
  return !config.anonymous && path?.startsWith("/api/") && path !== loginPath.toLowerCase() && config.baseURL === apiClient.defaults.baseURL;
}

export function apiSessionExpiry(): number {
  const session = getAuthSession();
  return session && session.expiresAt > Date.now() ? session.expiresAt : 0;
}

apiClient.interceptors.request.use((config) => {
  const session = getAuthSession();
  if (session && session.expiresAt > Date.now() && isProtectedRequest(config)) {
    config.headers.set("Authorization", `Bearer ${session.token}`);
    const signal = authRequestSignal();
    config.signal = config.signal instanceof AbortSignal ? AbortSignal.any([config.signal, signal]) : signal;
  }
  return config;
}, undefined, { synchronous: true });

apiClient.interceptors.response.use((response) => {
  if (isProtectedRequest(response.config) && response.config.signal?.aborted) {
    throw new axios.CanceledError();
  }
  return response;
}, (error: unknown) => {
  if (axios.isAxiosError(error) && error.response?.status === 401 && error.config && isProtectedRequest(error.config)) {
    const session = getAuthSession();
    // A delayed failure from the previous account must not sign out the current account.
    if (session && error.config.headers.get("Authorization") === `Bearer ${session.token}`) clearAuthSession();
  }
  return Promise.reject(error);
});

export default apiClient;
