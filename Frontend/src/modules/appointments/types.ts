import type { AppointmentStatus, CreateAppointmentDto } from "./sdk/appointmentsTypes";

// Form timestamps are datetime-local values; the API receives ISO UTC timestamps.
export type AppointmentValues = CreateAppointmentDto;
export interface AppointmentFilters {
  search: string;
  status: AppointmentStatus | "";
  date: string;
}
