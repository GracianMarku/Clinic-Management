export const UserRole = {
  Admin: "Admin",
  Doctor: "Doctor",
  Receptionist: "Receptionist",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export interface CreateUserRequest {
  email: string;
  password: string;
  role: UserRole;
}

export interface CreateUserResponse {
  message: string;
}

export interface Doctor {
  id: string;
  fullName: string;
}
