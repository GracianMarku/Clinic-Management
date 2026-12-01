import axios from "axios";
import apiClient from "@/lib/apiClient";
import type { Prescription } from "../../prescriptions/sdk/prescriptionsTypes";
import type { CreateVisitDto, UpdateVisitDto, Visit, VisitDocument } from "./visitsTypes";

const endpoint = "/api/Visit";

export async function getVisits(signal?: AbortSignal): Promise<Visit[]> {
  return (await apiClient.get<Visit[]>(endpoint, { signal })).data;
}

export async function getVisit(id: number, signal?: AbortSignal): Promise<Visit> {
  return (await apiClient.get<Visit>(`${endpoint}/${id}`, { signal })).data;
}

export async function createVisit(dto: CreateVisitDto): Promise<Visit> {
  return (await apiClient.post<Visit>(endpoint, dto)).data;
}

export async function updateVisit(id: number, dto: UpdateVisitDto): Promise<Visit> {
  return (await apiClient.put<Visit>(`${endpoint}/${id}`, dto)).data;
}

export async function deleteVisit(id: number): Promise<void> {
  await apiClient.delete<void>(endpoint, { params: { id } });
}

export async function getVisitPrescriptions(id: number, signal: AbortSignal): Promise<Prescription[]> {
  const { data } = await apiClient.get<Prescription[]>("/api/Prescription", { signal });
  return data.filter((prescription) => prescription.visitId === id);
}

export async function getVisitDocuments(id: number, signal: AbortSignal): Promise<VisitDocument[]> {
  const { data } = await apiClient.get<(VisitDocument & { storedFileName: string })[]>("/api/Document", { signal });
  return data.filter((document) => document.visitId === id).map((document) => ({
    documentId: document.documentId, visitId: document.visitId, uploadedAt: document.uploadedAt,
    type: document.type, description: document.description, fileName: document.fileName,
    contentType: document.contentType, sizeBytes: document.sizeBytes,
  }));
}

export function visitErrorKey(error: unknown): string {
  if (!axios.isAxiosError<unknown>(error)) return "errors.request";
  if (!error.response) return "errors.network";
  const { data, status } = error.response;
  const message = typeof data === "object" && data !== null && "message" in data ? data.message : null;
  switch (status) {
    case 400: return "errors.validation";
    case 401: return "errors.unauthorized";
    case 403: return "errors.forbidden";
    case 404: return "errors.notFound";
    case 409:
      switch (message) {
        case "Reopen the linked visit before deleting it.": return "errors.reopenBeforeDelete";
        case "The appointment must be checked in before creating a visit.":
        case "The appointment status is incompatible with this visit transition.": return "errors.appointmentStatus";
        case "The appointment link cannot be changed after visit creation.": return "errors.appointmentLocked";
        case "The patient and doctor must match the appointment.": return "errors.appointmentPatient";
        case "A visit with clinical records cannot be reassigned.": return "errors.reassignment";
        case "You cannot delete this visit, because it has documents": return "errors.hasDocuments";
        case "You cannot delete this visit, because it has prescriptions": return "errors.hasPrescriptions";
        case "Appointment does not belong  to the select patient": return "errors.appointmentPatient";
        case "Appointment already has a visit":
        case "Appointment already has a visit.":
        case "This appointment already has another visit": return "errors.appointmentTaken";
        default: return "errors.conflict";
      }
    default: return "errors.request";
  }
}
