export const AppointmentStatus = {
  Scheduled: "Scheduled",
  CheckedIn: "CheckedIn",
  Completed: "Completed",
  Cancelled: "Cancelled",
  NoShow: "NoShow",
} as const;

export type AppointmentStatus = (typeof AppointmentStatus)[keyof typeof AppointmentStatus];
export const appointmentStatuses = Object.values(AppointmentStatus);

export interface CreateAppointmentDto {
  patientId: number;
  doctorId: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  reason: string;
  notes: string;
}

// The existing backend Create and Update DTOs have identical fields and nullability.
export type UpdateAppointmentDto = CreateAppointmentDto;
export interface Appointment extends CreateAppointmentDto {
  appointmentId: number;
  doctorName?: string | null;
}
