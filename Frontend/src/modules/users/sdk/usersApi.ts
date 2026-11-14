import apiClient from "@/lib/apiClient";

import type {
    CreateUserRequest, CreateUserResponse,
} from "./usersTypes";

export const createUser = async (data: CreateUserRequest): Promise<CreateUserResponse> => {
  const response = await apiClient.post<CreateUserResponse>(
    "/api/Auth/register",
    data
  );

  return response.data;
};

