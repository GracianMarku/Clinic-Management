import apiClient from "@/lib/apiClient";

export interface PortalVisit {
  visitId: number;
  visitDate: string;
}

export interface PortalPrescriptionItem {
  prescriptionItemId: number;
  medicationName: string;
  dose: string;
  frequency: string;
  duration: string;
  instructions: string | null;
}

export interface PortalPrescription {
  prescriptionId: number;
  visitId: number;
  date: string;
  releasedAt: string;
  items: PortalPrescriptionItem[];
}

export async function getPortalVisits(signal: AbortSignal, id?: number) {
  if (id === undefined) return (await apiClient.get<PortalVisit[]>("/api/me/visits", { signal })).data;
  return [(await apiClient.get<PortalVisit>(`/api/me/visits/${id}`, { signal })).data];
}

export async function getPortalPrescriptions(signal: AbortSignal, id?: number) {
  if (id === undefined) return (await apiClient.get<PortalPrescription[]>("/api/me/prescriptions", { signal })).data;
  return [(await apiClient.get<PortalPrescription>(`/api/me/prescriptions/${id}`, { signal })).data];
}
