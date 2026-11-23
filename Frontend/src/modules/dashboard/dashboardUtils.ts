import { appointmentDate, dateKey } from "../appointments/appointmentUtils";
import { AppointmentStatus, type Appointment } from "../appointments/sdk/appointmentsTypes";
import type { Visit } from "../visits/sdk/visitsTypes";

export function dashboardSchedule(appointments: Appointment[], now: Date) {
  const day = dateKey(now);
  const end = new Date(now);
  end.setDate(end.getDate() + 7);
  let today = 0;
  const upcoming = appointments.flatMap((appointment) => {
    const start = appointmentDate(appointment.startTime);
    if (dateKey(start) === day) today += 1;
    const active = appointment.status === AppointmentStatus.Scheduled || appointment.status === AppointmentStatus.CheckedIn;
    return active && start > now && start < end ? [{ appointment, start }] : [];
  }).sort((first, second) => first.start.getTime() - second.start.getTime()
    || first.appointment.appointmentId - second.appointment.appointmentId);
  return { today, upcoming };
}

export function completedVisitsToday(visits: Pick<Visit, "visitDate" | "status">[], now: Date): number {
  const day = dateKey(now);
  return visits.filter((visit) => visit.status === "Completed" && dateKey(appointmentDate(visit.visitDate)) === day).length;
}
