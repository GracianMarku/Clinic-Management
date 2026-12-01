import type { Role, StaffRole } from "@/modules/auth/permissions";

export interface UpdateUserRequest {
  fullName: string;
  email: string;
  role: Role;
}

export interface CreateUserRequest extends Omit<UpdateUserRequest, "role"> {
  role: StaffRole;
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
