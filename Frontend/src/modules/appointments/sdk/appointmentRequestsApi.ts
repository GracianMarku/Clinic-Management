import axios from "axios";
import apiClient from "@/lib/apiClient";
import type { Appointment } from "./appointmentsTypes";

export const requestStatuses = ["Pending", "Confirmed", "Rejected"] as const;
export type RequestStatus = (typeof requestStatuses)[number];

export interface CreateAppointmentRequest {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  requestedDateTime: string;
}

export interface AppointmentRequestReceipt {
  id: number;
  status: RequestStatus;
  createdAt: string;
}

export interface AppointmentRequest extends AppointmentRequestReceipt, CreateAppointmentRequest {
  processedAt: string | null;
  processedByUserId: string | null;
  appointmentId: number | null;
}

export interface AppointmentRequestPage {
  items: AppointmentRequest[];
  page: number;
  pageSize: number;
  total: number;
}

export interface RequestAvailability {
  startTime: string;
  endTime: string;
  availableDoctors: { doctorId: string; displayName: string }[];
}

export interface ConfirmAppointmentRequest {
  patientId: number;
  doctorId: string;
  appointmentDateTime: string;
}

export interface ConfirmedAppointmentRequest {
  request: AppointmentRequest;
  appointment: Appointment;
}

const path = "/api/appointment-requests";

export async function submitAppointmentRequest(dto: CreateAppointmentRequest) {
  return (await apiClient.post<AppointmentRequestReceipt>(path, dto, { anonymous: true })).data;
}

export async function listAppointmentRequests(page: number, pageSize: number, status?: RequestStatus, signal?: AbortSignal) {
  return (await apiClient.get<AppointmentRequestPage>(path, { params: { page, pageSize, status }, signal })).data;
}

export async function getAppointmentRequest(id: number, signal?: AbortSignal) {
  return (await apiClient.get<AppointmentRequest>(`${path}/${id}`, { signal })).data;
}

export async function getRequestAvailability(id: number, requestedDateTime?: string, signal?: AbortSignal) {
  return (await apiClient.get<RequestAvailability>(`${path}/${id}/availability`, {
    params: { requestedDateTime }, signal,
  })).data;
}

export async function confirmAppointmentRequest(id: number, dto: ConfirmAppointmentRequest) {
  return (await apiClient.post<ConfirmedAppointmentRequest>(`${path}/${id}/confirm`, dto)).data;
}

export async function rejectAppointmentRequest(id: number) {
  return (await apiClient.post<AppointmentRequest>(`${path}/${id}/reject`)).data;
}

export function requestHttpStatus(error: unknown) {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function appointmentRequestErrorKey(error: unknown) {
  switch (requestHttpStatus(error)) {
    case 400: return "validation";
    case 401: return "unauthorized";
    case 403: return "forbidden";
    case 404: return "notFound";
    case 409: return "conflict";
    case 429: return "rateLimit";
    default: return "request";
  }
}
