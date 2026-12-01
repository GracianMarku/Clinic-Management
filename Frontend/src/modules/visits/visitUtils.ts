import { appointmentDate, dateKey, toLocalDateTime, validDateTime } from "../appointments/appointmentUtils";
import { visitStatuses, type UpdateVisitDto, type Visit, type VisitStatus } from "./sdk/visitsTypes";

export interface VisitFilters {
  search: string;
  status: VisitStatus | "";
  from: string;
  to: string;
}

export const blankFilters: VisitFilters = { search: "", status: "", from: "", to: "" };
export const clinicalFields = { complaint: 1000, anamnesis: 2000, physicalExam: 2000, diagnosis: 1000, treatmentPlan: 2000 } as const;
export const vitalRanges = { temperature: [30, 45], heartRate: [20, 250], spO2: [0, 100] } as const;
export const clinicalKeys = Object.keys(clinicalFields) as (keyof typeof clinicalFields)[];
export const vitalKeys = Object.keys(vitalRanges) as (keyof typeof vitalRanges)[];

export function isVisitId(value: number): boolean {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}

export function filterVisits(visits: Visit[], filters: VisitFilters, names: ReadonlyMap<number, string>): Visit[] {
  const query = filters.search.trim().toLocaleLowerCase();
  return visits.filter((visit) => {
    const day = dateKey(appointmentDate(visit.visitDate));
    return (!query || [names.get(visit.patientId), visit.patientId, visit.doctorId, visit.visitId]
      .some((field) => String(field ?? "").toLocaleLowerCase().includes(query)))
      && (!filters.status || visit.status === filters.status)
      && (!filters.from || day >= filters.from)
      && (!filters.to || day <= filters.to);
  }).sort((first, second) => appointmentDate(second.visitDate).getTime() - appointmentDate(first.visitDate).getTime() || second.visitId - first.visitId);
}

export function visitStats(visits: Visit[], now: Date) {
  const today = dateKey(now);
  const days = visits.map((visit) => dateKey(appointmentDate(visit.visitDate)));
  return { total: visits.length, today: days.filter((day) => day === today).length,
    month: days.filter((day) => day.slice(0, 7) === today.slice(0, 7)).length };
}

export function formatVisitDate(value: string, language: string, fallback: string): string {
  const date = appointmentDate(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" }).format(date)
    : fallback;
}

export function initialVisit(visit?: Visit): UpdateVisitDto {
  if (visit) {
    return {
      patientId: visit.patientId,
      doctorId: visit.doctorId,
      appointmentId: visit.appointmentId,
      visitDate: toLocalDateTime(visit.visitDate),
      status: visit.status,
      complaint: visit.complaint,
      anamnesis: visit.anamnesis,
      physicalExam: visit.physicalExam,
      diagnosis: visit.diagnosis,
      treatmentPlan: visit.treatmentPlan,
      temperature: visit.temperature,
      bloodPressure: visit.bloodPressure,
      heartRate: visit.heartRate,
      spO2: visit.spO2,
    };
  }
  return {
    patientId: 0, doctorId: "", appointmentId: null, visitDate: toLocalDateTime(new Date().toISOString()).slice(0, 16), status: "Draft",
    complaint: null, anamnesis: null, physicalExam: null, diagnosis: null, treatmentPlan: null,
    temperature: null, bloodPressure: null, heartRate: null, spO2: null,
  };
}

export function validateVisit(values: UpdateVisitDto): Partial<Record<keyof UpdateVisitDto, string>> {
  const errors: Partial<Record<keyof UpdateVisitDto, string>> = {};
  if (!isVisitId(values.patientId)) errors.patientId = "validation.required";
  if (!values.doctorId.trim()) errors.doctorId = "validation.required";
  else if (values.doctorId.length > 100) errors.doctorId = "validation.length";
  if (values.appointmentId !== null && !isVisitId(values.appointmentId)) errors.appointmentId = "validation.appointment";
  if (!values.visitDate) errors.visitDate = "validation.required";
  else if (!validDateTime(values.visitDate) || /^0001-01-01T00:00(?::00(?:\.0+)?)?$/.test(values.visitDate)) errors.visitDate = "validation.date";
  if (!visitStatuses.includes(values.status)) errors.status = "validation.status";
  for (const field of clinicalKeys) {
    if ((values[field]?.length ?? 0) > clinicalFields[field]) errors[field] = "validation.length";
  }
  if ((values.bloodPressure?.length ?? 0) > 20) errors.bloodPressure = "validation.length";
  for (const field of vitalKeys) {
    const value = values[field];
    const [min, max] = vitalRanges[field];
    if (value !== null && (!Number.isFinite(value) || value < min || value > max || (field !== "temperature" && !Number.isInteger(value)))) {
      errors[field] = field === "temperature" ? "validation.range" : "validation.integerRange";
    }
  }
  return errors;
}

export function toVisitDto(values: UpdateVisitDto, originalDate?: string): UpdateVisitDto {
  return {
    ...values,
    visitDate: originalDate && values.visitDate === toLocalDateTime(originalDate) ? originalDate : new Date(values.visitDate).toISOString(),
    bloodPressure: values.bloodPressure?.trim() || null,
    complaint: values.complaint?.trim() || null,
    anamnesis: values.anamnesis?.trim() || null,
    physicalExam: values.physicalExam?.trim() || null,
    diagnosis: values.diagnosis?.trim() || null,
    treatmentPlan: values.treatmentPlan?.trim() || null,
  };
}

export function canDeleteVisit(visit: Visit): boolean {
  return visit.status !== "Completed" || visit.appointmentId === null;
}
