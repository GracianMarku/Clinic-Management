import axios from "axios";
import apiClient from "@/lib/apiClient";
import type { CreatePrescriptionDto, Prescription, UpdatePrescriptionDto } from "./prescriptionsTypes";

const path = "/api/Prescription";

export async function getPrescriptions(signal?: AbortSignal): Promise<Prescription[]> {
  return (await apiClient.get<Prescription[]>(path, { signal })).data;
}

export async function getPrescription(id: number, signal?: AbortSignal): Promise<Prescription> {
  return (await apiClient.get<Prescription>(path + "/" + id, { signal })).data;
}

export async function createPrescription(dto: CreatePrescriptionDto): Promise<Prescription> {
  return (await apiClient.post<Prescription>(path, dto)).data;
}

export async function updatePrescription(id: number, dto: UpdatePrescriptionDto): Promise<Prescription> {
  return (await apiClient.put<Prescription>(path, dto, { params: { id } })).data;
}

export async function releasePrescription(id: number) {
  return (await apiClient.post<{ prescriptionId: number; releasedAt: string; releasedByUserId: string }>(path + "/" + id + "/release")).data;
}

export async function deletePrescription(id: number): Promise<void> {
  await apiClient.delete<void>(path, { params: { id } });
}

export function prescriptionErrorKey(error: unknown): string {
  if (!axios.isAxiosError<unknown>(error)) return "errors.request";
  if (!error.response) return "errors.network";
  const { status, data } = error.response;
  const message = typeof data === "object" && data !== null && "message" in data ? data.message : null;
  switch (message) {
    case "You cannot delete this prescription because it has prescription items": return "errors.hasItems";
    case "Prescription cannot be in the future":
    case "Prescription date cannot be in the future": return "errors.future";
    case "This medication already exists in prescription":
    case "This medication already exists in prescription.":
    case "This prescription has already this medication": return "errors.duplicate";
    case "The visit must be completed before releasing a prescription.": return "release.requireCompleted";
    case "Add at least one medication before releasing a prescription.": return "release.requireItems";
    case "A prescription cannot be moved to a different patient.":
    case "A medication cannot be moved to a different patient.": return "errors.crossPatient";
  }
  switch (status) {
    case 400: return "errors.validation";
    case 401: return "errors.unauthorized";
    case 403: return "errors.forbidden";
    case 404: return "errors.notFound";
    case 409: return "errors.conflict";
    default: return "errors.request";
  }
}
