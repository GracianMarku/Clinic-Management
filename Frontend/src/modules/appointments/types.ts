// Local UI model; the numeric status values match the backend AppointmentStatus enum.
export const appointmentStatuses = [1, 2, 3, 4, 5] as const;
export type AppointmentStatus = (typeof appointmentStatuses)[number];
export interface AppointmentValues {
  patientId: number;
  doctorId: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  reason: string;
  notes: string;
}
export interface Appointment extends AppointmentValues { id: string }
export interface AppointmentFilters {
  search: string;
  status: AppointmentStatus | "";
  date: string;
}
