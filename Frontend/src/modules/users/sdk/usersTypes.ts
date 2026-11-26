export const UserRole = {
  Admin: "Admin",
  Doctor: "Doctor",
  Receptionist: "Receptionist",
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  role: UserRole;
}

export interface CreateUserRequest extends UpdateUserRequest {
  password: string;
}

export interface CreateUserResponse {
  message: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
}

export interface Doctor {
  id: string;
  fullName: string;
}

export interface UpcomingAppointment {
  appointmentId: number;
  startTime: string;
  endTime: string;
}
