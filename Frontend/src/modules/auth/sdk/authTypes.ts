export interface LoginRequest {
    email: string;
    password: string;
}

export interface CreatePatientAccountRequest extends LoginRequest {
    patientId: number;
}

export interface PatientAccount {
    userId: string;
    patientId: number;
    email: string;
}

export interface PatientAccountStatus {
    exists: boolean;
    email: string | null;
}

export interface AuthResponse {
    token: string;
    email: string;
    role: string;
    expiresAt: string;
}
