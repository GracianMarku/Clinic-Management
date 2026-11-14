import apiClient  from "@/lib/apiClient";
import type { LoginRequest, AuthResponse } from "./authTypes";

export const login = async (data: LoginRequest):
    Promise<AuthResponse> => {
        const response = await apiClient.post<AuthResponse>("/api/Auth/login", data);
        
        return response.data;
    };

    