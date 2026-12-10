import type { AppointmentStatus, CreateAppointmentDto } from "./sdk/appointmentsTypes";
import type { AppointmentAvailabilitySlotDto } from "./sdk/aiAppointmentTypes";

// Form timestamps are datetime-local values; the API receives ISO UTC timestamps.
export type AppointmentValues = CreateAppointmentDto;
export type AppointmentSlotPrefill = AppointmentAvailabilitySlotDto & Pick<CreateAppointmentDto, "doctorId">;
export interface AppointmentFilters {
  search: string;
  status: AppointmentStatus | "";
  date: string;
}
