import apiClient from "@/lib/apiClient";
import { appointmentDate } from "../../appointments/appointmentUtils";

import type {
  CreateUserRequest, CreateUserResponse, Doctor, UpcomingAppointment, UpdateUserRequest, User,
} from "./usersTypes";

export const createUser = async (data: CreateUserRequest): Promise<CreateUserResponse> => {
  const response = await apiClient.post<CreateUserResponse>(
    "/api/Auth/register",
    data
  );

  return response.data;
};

export async function getUsers(signal?: AbortSignal): Promise<User[]> {
  return (await apiClient.get<User[]>("/api/users", { signal })).data;
}

export async function getDoctors(signal?: AbortSignal): Promise<Doctor[]> {
  return (await apiClient.get<Doctor[]>("/api/users/doctors", { signal })).data;
}

export async function updateUser(id: string, values: UpdateUserRequest): Promise<void> {
  await apiClient.put<void>(`/api/users/${encodeURIComponent(id)}`, values);
}

export async function getUpcomingAppointments(id: string, signal?: AbortSignal): Promise<UpcomingAppointment[]> {
  const { data } = await apiClient.get<UpcomingAppointment[]>(`/api/users/${encodeURIComponent(id)}/upcoming-appointments`, { signal });
  if (!Array.isArray(data) || !data.every((appointment) =>
    appointment && Number.isInteger(appointment.appointmentId) &&
    typeof appointment.startTime === "string" && Number.isFinite(appointmentDate(appointment.startTime).getTime()) &&
    typeof appointment.endTime === "string" && Number.isFinite(appointmentDate(appointment.endTime).getTime()),
  )) {
    throw new Error("Invalid upcoming appointments response");
  }
  return data;
}

export async function deleteUser(id: string, confirm: boolean): Promise<void> {
  await apiClient.delete<void>(`/api/users/${encodeURIComponent(id)}`, {
    params: confirm ? { confirm: true } : undefined,
  });
}
