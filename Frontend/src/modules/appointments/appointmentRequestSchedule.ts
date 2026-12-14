import { appointmentDate } from "./appointmentUtils";

// Public scheduling settings are not exposed by the API. Keep this fallback in
// sync with the AppointmentAvailability section in the backend configuration.
const clinic = {
  timeZone: "Europe/Belgrade",
  workingDays: [1, 2, 3, 4, 5],
  openingMinute: 8 * 60,
  closingMinute: 17 * 60,
  durationMinutes: 30,
  cadenceMinutes: 15,
  horizonDays: 30,
};

const clinicClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: clinic.timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

export function clinicInputTime(instant: Date) {
  const parts = Object.fromEntries(clinicClock.formatToParts(instant).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}`;
}

export function formatClinicTime(value: string, language?: string, timeOnly = false) {
  return new Intl.DateTimeFormat(language, {
    timeZone: clinic.timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    ...(timeOnly ? {} : { year: "numeric", month: "short", day: "numeric" }),
  }).format(appointmentDate(value));
}

export function clinicDateLimits(now = new Date()) {
  const min = clinicInputTime(now).slice(0, 10);
  const last = new Date(`${min}T00:00:00Z`);
  last.setUTCDate(last.getUTCDate() + clinic.horizonDays - 1);
  return { min, max: last.toISOString().slice(0, 10) };
}

export function clinicRequestTimes(date: string, now = new Date()) {
  const { min, max } = clinicDateLimits(now);
  if (date < min || date > max || !clinic.workingDays.includes(new Date(`${date}T00:00:00Z`).getUTCDay())) return [];
  const earliest = clinicInputTime(now);
  const times: string[] = [];
  for (let minute = clinic.openingMinute; minute + clinic.durationMinutes <= clinic.closingMinute; minute += clinic.cadenceMinutes) {
    const time = `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
    if (`${date}T${time}:00` > earliest) times.push(time);
  }
  return times;
}
