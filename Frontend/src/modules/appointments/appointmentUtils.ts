import { mockDoctors, mockPatients } from "./data/mockAppointments";
import { appointmentStatuses, type Appointment, type AppointmentFilters, type AppointmentValues } from "./types";

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function patientName(id: number) { return mockPatients.find((p) => p.id === id)?.name ?? String(id); }
export function doctorName(id: string) { return mockDoctors.find((d) => d.id === id)?.name ?? id; }

export function filterAppointments(appointments: Appointment[], filters: AppointmentFilters) {
  const query = filters.search.trim().toLocaleLowerCase();
  return appointments.filter((item) =>
    (!query || `${patientName(item.patientId)} ${doctorName(item.doctorId)}`.toLocaleLowerCase().includes(query))
    && (filters.status === "" || item.status === filters.status)
    && (!filters.date || item.startTime.slice(0, 10) === filters.date)
  ).sort((a, b) => a.startTime.localeCompare(b.startTime) || a.id.localeCompare(b.id));
}

export function appointmentStats(appointments: Appointment[], now: Date) {
  return {
    total: appointments.length,
    today: appointments.filter((a) => a.startTime.slice(0, 10) === dateKey(now)).length,
    upcoming: appointments.filter((a) => (a.status === 1 || a.status === 2) && new Date(a.startTime) > now).length,
    cancelled: appointments.filter((a) => a.status === 4).length,
  };
}

export function calendarDays(month: string) {
  const first = new Date(`${month}-01T12:00:00`);
  const start = new Date(first);
  start.setDate(1 - (first.getDay() + 6) % 7);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return dateKey(date);
  });
}

export function validDateTime(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return false;
  return `${dateKey(date)}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}` === value;
}
export type AppointmentErrors = Partial<Record<keyof AppointmentValues, string>>;
export function validateAppointment(values: AppointmentValues): AppointmentErrors {
  const errors: AppointmentErrors = {};
  if (!mockPatients.some((p) => p.id === values.patientId)) errors.patientId = "validation.required";
  if (!mockDoctors.some((d) => d.id === values.doctorId)) errors.doctorId = "validation.required";
  for (const key of ["startTime", "endTime"] as const) {
    if (!values[key]) errors[key] = "validation.required";
    else if (!validDateTime(values[key])) errors[key] = "validation.dateTime";
  }
  if (!errors.startTime && !errors.endTime && new Date(values.endTime) <= new Date(values.startTime)) errors.endTime = "validation.endAfterStart";
  if (!appointmentStatuses.includes(values.status)) errors.status = "validation.status";
  // Reason and Notes remain strings; the validators do not require non-empty text.
  return errors;
}
