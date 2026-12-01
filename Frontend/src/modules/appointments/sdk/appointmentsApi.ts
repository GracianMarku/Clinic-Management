import axios from "axios";
import apiClient from "@/lib/apiClient";
import type { Appointment, CreateAppointmentDto, UpdateAppointmentDto } from "./appointmentsTypes";

export async function getAppointments(signal?: AbortSignal): Promise<Appointment[]> {
  return (await apiClient.get<Appointment[]>("/api/Appointment", { signal })).data;
}

export async function getAppointment(id: number, signal?: AbortSignal): Promise<Appointment> {
  return (await apiClient.get<Appointment>(`/api/Appointment/${id}`, { signal })).data;
}

export async function createAppointment(dto: CreateAppointmentDto): Promise<Appointment> {
  return (await apiClient.post<Appointment>("/api/Appointment", dto)).data;
}

export async function updateAppointment(id: number, dto: UpdateAppointmentDto): Promise<Appointment> {
  return (await apiClient.put<Appointment>(`/api/Appointment/${id}`, dto)).data;
}

export async function cancelAppointment(id: number): Promise<Appointment> {
  return (await apiClient.post<Appointment>(`/api/Appointment/${id}/cancel`)).data;
}

export async function deleteAppointment(id: number): Promise<void> {
  // The controller has [HttpDelete] with no route template: id binds from the query.
  await apiClient.delete<void>("/api/Appointment", { params: { id } });
}

export function appointmentErrorKey(error: unknown): string {
  if (!axios.isAxiosError<unknown>(error)) return "errors.request";
  if (!error.response) return "errors.network";
  if (error.response.status === 409) {
    const data = error.response.data;
    const message = typeof data === "object" && data !== null && "message" in data ? data.message : null;
    if (message === "Doctor already has an appointment in this range" || message === "Doctor already has an appointment in this time range") return "errors.doctorOverlap";
    if (message === "Patient already has an appointent in this range" || message === "Patient already has an appointment in this time range") return "errors.patientOverlap";
    return "errors.conflict";
  }
  switch (error.response.status) {
    case 400: return "errors.validation";
    case 401: return "errors.unauthorized";
    case 403: return "errors.forbidden";
    case 404: return "errors.notFound";
    default: return "errors.request";
  }
}
