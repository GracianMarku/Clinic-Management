import apiClient from "@/lib/apiClient";

import type {
    CreateUserRequest, CreateUserResponse, Doctor,
} from "./usersTypes";

export const createUser = async (data: CreateUserRequest): Promise<CreateUserResponse> => {
  const response = await apiClient.post<CreateUserResponse>(
    "/api/Auth/register",
    data
  );

  return response.data;
};

export async function getDoctors(signal?: AbortSignal): Promise<Doctor[]> {
  return (await apiClient.get<Doctor[]>("/api/users/doctors", { signal })).data;
}

