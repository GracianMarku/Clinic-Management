import { isRole, type Role } from "./permissions";

export interface AuthSession {
  readonly identityId: string;
  readonly email: string;
  readonly role: Role;
  readonly token: string;
  readonly expiresAt: number;
  readonly version: number;
}

const storageKey = "clinic-auth-session";
const roleClaim = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";
const listeners = new Set<() => void>();
let version = 0;
let requests = new AbortController();
let expiryTimer: ReturnType<typeof setTimeout> | undefined;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseSession(response: unknown): Omit<AuthSession, "version"> | undefined {
  if (!isRecord(response)) return;
  const { email, token, role, expiresAt } = response;
  if (typeof email !== "string" || !email.trim() || typeof token !== "string" ||
      !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || !isRole(role) || typeof expiresAt !== "string") return;

  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload: unknown = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded), (byte) => byte.charCodeAt(0))));
    if (!isRecord(payload) || typeof payload.sub !== "string" || !payload.sub.trim() ||
        typeof payload.exp !== "number" || !Number.isFinite(payload.exp) || (payload[roleClaim] ?? payload.role) !== role) return;
    const expiry = Math.min(Date.parse(expiresAt), payload.exp * 1000);
    if (!Number.isFinite(expiry) || expiry <= Date.now()) return;
    return { identityId: payload.sub, email, role, token, expiresAt: expiry };
  } catch {
    return;
  }
}

function persistSession(session: AuthSession | undefined) {
  try {
    if (session) {
      const { token, email, role, expiresAt } = session;
      sessionStorage.setItem(storageKey, JSON.stringify({ token, email, role, expiresAt: new Date(expiresAt).toISOString() }));
    } else {
      sessionStorage.removeItem(storageKey);
    }
  } catch {
    // The session can continue in memory if browser storage is unavailable.
  }
}

function restoreSession(): AuthSession | undefined {
  try {
    const stored = sessionStorage.getItem(storageKey);
    if (stored === null) return;
    const session = parseSession(JSON.parse(stored));
    if (session) return { ...session, version: ++version };
  } catch {
    // Discard malformed or unavailable stored data.
  }
  persistSession(undefined);
}

let session = restoreSession();

function scheduleExpiry() {
  clearTimeout(expiryTimer);
  if (!session) return;
  const remaining = session.expiresAt - Date.now();
  if (remaining <= 0) clearAuthSession();
  else expiryTimer = setTimeout(scheduleExpiry, Math.min(remaining, 2_147_483_647));
}

export function getAuthSession() {
  return session;
}

export function authRequestSignal() {
  return requests.signal;
}

export function subscribeToAuthSession(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function updateSession(next: AuthSession | undefined) {
  session = next;
  requests.abort();
  requests = new AbortController();
  persistSession(next);
  scheduleExpiry();
  listeners.forEach((listener) => listener());
}

export function startAuthSession(response: unknown): AuthSession {
  const validated = parseSession(response);
  if (!validated) throw new Error("Invalid authentication response.");
  const next = { ...validated, version: ++version };
  updateSession(next);
  return next;
}

export function clearAuthSession() {
  if (session) updateSession(undefined);
}

scheduleExpiry();
