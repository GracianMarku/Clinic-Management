import { isVisitId } from "../visits/visitUtils";
import type { VisitReference } from "./hooks/usePrescriptions";
import type { Prescription } from "./sdk/prescriptionsTypes";

export interface Filters { search: string; from: string; to: string }
export const blankFilters: Filters = { search: "", from: "", to: "" };
export const itemFields = [
  { key: "medicationName", max: 200 }, { key: "dose", max: 100 },
  { key: "frequency", max: 100 }, { key: "duration", max: 100 },
] as const;

export function parsePrescriptionId(value?: string): number | null {
  const id = value && /^\d+$/.test(value) ? Number(value) : 0;
  return isVisitId(id) ? id : null;
}

export function utcDay(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function formatPrescriptionDay(value: string, language: string, fallback: string): string {
  const date = new Date(value.slice(0, 10) + "T00:00:00Z");
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(date) : fallback;
}

export function filterPrescriptions(records: Prescription[], filters: Filters, visits?: Map<number, VisitReference>, patients?: Map<number, string>) {
  const query = filters.search.trim().toLocaleLowerCase();
  return records.filter((record) => {
    const day = record.date.slice(0, 10);
    const visit = visits?.get(record.visitId);
    const patient = visit && patients?.get(visit.patientId);
    return (!filters.from || day >= filters.from) && (!filters.to || day <= filters.to)
      && (!query || [record.prescriptionId, record.visitId, patient].some((field) => String(field ?? "").toLocaleLowerCase().includes(query)));
  }).sort((first, second) => second.date.localeCompare(first.date) || second.prescriptionId - first.prescriptionId);
}
