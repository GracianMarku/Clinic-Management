import type { Patient } from "../patients/sdk/patientsTypes";
import type { Doctor } from "../users/sdk/usersTypes";
import { AppointmentStatus, type Appointment } from "./sdk/appointmentsTypes";
import type { AppointmentFilters, AppointmentValues } from "./types";
import type { AppointmentAvailabilitySlotDto } from "./sdk/aiAppointmentTypes";

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function patientName(id: number, patients: readonly Patient[]): string {
  const patient = patients.find((item) => item.patientId === id);
  return patient ? `${patient.firstName} ${patient.lastName}` : String(id);
}

export function doctorName(appointment: Appointment, doctors: readonly Doctor[] | undefined): string | undefined {
  return appointment.doctorName?.trim() || doctors?.find((doctor) => doctor.id === appointment.doctorId)?.fullName;
}

// Services compare DateTime values against UtcNow. SQL datetime2 loses DateTime.Kind,
// so offsetless responses are interpreted as UTC, matching newly submitted values.
// Legacy timestamps need backend confirmation/migration if they were stored as local time.
export function appointmentDate(value: string): Date {
  return new Date(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`);
}

export function toLocalDateTime(value: string): string {
  const date = appointmentDate(value);
  if (!Number.isFinite(date.getTime())) return "";
  return `${dateKey(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function inputDate(value: string, original?: string): Date {
  // An unchanged edit must preserve the original instant, including the second
  // occurrence of a clock time when daylight saving time ends.
  return original && toLocalDateTime(original) === value ? appointmentDate(original) : new Date(value);
}

export function toAppointmentDto(values: AppointmentValues, original?: Appointment, slot?: AppointmentAvailabilitySlotDto): AppointmentValues {
  function apiTime(field: "startTime" | "endTime"): string {
    if (slot) return appointmentDate(slot[field]).toISOString();
    return original && values[field] === toLocalDateTime(original[field]) ? original[field] : new Date(values[field]).toISOString();
  }
  return {
    patientId: values.patientId, doctorId: values.doctorId.trim(),
    startTime: apiTime("startTime"), endTime: apiTime("endTime"),
    reason: values.reason.trim(), notes: values.notes.trim(),
  };
}

export function appointmentFormValues(appointment: Appointment): AppointmentValues {
  return {
    patientId: appointment.patientId, doctorId: appointment.doctorId,
    startTime: toLocalDateTime(appointment.startTime), endTime: toLocalDateTime(appointment.endTime),
    reason: appointment.reason ?? "", notes: appointment.notes ?? "",
  };
}

export function canReschedule(appointment: Appointment): boolean {
  return appointment.visitId === null &&
    (appointment.status === AppointmentStatus.Scheduled || appointment.status === AppointmentStatus.CheckedIn);
}

export function isAppointmentReadyForVisit(appointment: Appointment): boolean {
  return appointment.visitId === null && appointment.status === AppointmentStatus.CheckedIn;
}

export function canMarkNoShow(appointment: Appointment): boolean {
  return appointment.visitId === null && appointment.status === AppointmentStatus.Scheduled;
}

export function filterAppointments(appointments: Appointment[], filters: AppointmentFilters, patients: readonly Patient[], doctors: readonly Doctor[] | undefined): Appointment[] {
  const query = filters.search.trim().toLocaleLowerCase();
  return appointments.filter((item) =>
    (!query || `${patientName(item.patientId, patients)} ${doctorName(item, doctors) ?? ""}`.toLocaleLowerCase().includes(query))
    && (filters.status === "" || item.status === filters.status)
    && (!filters.date || dateKey(appointmentDate(item.startTime)) === filters.date)
  ).sort((a, b) => appointmentDate(b.startTime).getTime() - appointmentDate(a.startTime).getTime() || b.appointmentId - a.appointmentId);
}

export function appointmentStats(appointments: Appointment[], now: Date) {
  return {
    total: appointments.length,
    today: appointments.filter((a) => dateKey(appointmentDate(a.startTime)) === dateKey(now)).length,
    upcoming: appointments.filter((a) => (a.status === AppointmentStatus.Scheduled || a.status === AppointmentStatus.CheckedIn) && appointmentDate(a.startTime) > now).length,
    cancelled: appointments.filter((a) => a.status === AppointmentStatus.Cancelled).length,
  };
}

export function calendarDays(month: string): string[] {
  const first = new Date(`${month}-01T12:00:00`);
  const start = new Date(first);
  start.setDate(1 - (first.getDay() + 6) % 7);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return dateKey(date);
  });
}

export function validDateTime(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?$/.test(value) || Number(value.slice(0, 4)) < 1) return false;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return false;
  const local = `${dateKey(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return local === value.slice(0, 16) && (value.length === 16 || date.getSeconds() === Number(value.slice(17, 19)));
}

export type AppointmentErrors = Partial<Record<keyof AppointmentValues, string>>;
export function validateAppointment(values: AppointmentValues, patients: readonly Patient[], now = new Date(), original?: Appointment,
  slot?: AppointmentAvailabilitySlotDto): AppointmentErrors {
  const errors: AppointmentErrors = {};
  if (!Number.isInteger(values.patientId) || values.patientId <= 0 || values.patientId > 2147483647 || !patients.some((p) => p.patientId === values.patientId)) errors.patientId = "validation.patient";
  if (!values.doctorId.trim()) errors.doctorId = "validation.required";
  const instant = (key: "startTime" | "endTime") => slot ? appointmentDate(slot[key]) : inputDate(values[key], original?.[key]);
  for (const key of ["startTime", "endTime"] as const) {
    if (!values[key]) errors[key] = "validation.required";
    else if (slot ? !Number.isFinite(instant(key).getTime()) : !validDateTime(values[key])) errors[key] = "validation.dateTime";
  }
  const scheduleChanged = !original || values.patientId !== original.patientId || values.doctorId !== original.doctorId ||
    values.startTime !== toLocalDateTime(original.startTime) || values.endTime !== toLocalDateTime(original.endTime);
  if (scheduleChanged && !errors.startTime && instant("startTime") < now) errors.startTime = "validation.future";
  if (!errors.startTime && !errors.endTime && instant("endTime") <= instant("startTime")) errors.endTime = "validation.endAfterStart";
  return errors;
}
