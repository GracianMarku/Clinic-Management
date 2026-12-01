import { isVisitId } from "../visits/visitUtils";
import type { VisitReference } from "./hooks/usePrescriptions";
import type { Prescription } from "./sdk/prescriptionsTypes";
import type { PrescriptionMedicationInput } from "./sdk/prescriptionItemsTypes";

export interface Filters { search: string; from: string; to: string }
export const blankFilters: Filters = { search: "", from: "", to: "" };
export const itemFields = [
  { key: "medicationName", max: 200 }, { key: "dose", max: 100 },
  { key: "frequency", max: 100 }, { key: "duration", max: 100 },
] as const;

export function readMedication(fields: FormData, prefix = ""): PrescriptionMedicationInput {
  const value = (key: string) => String(fields.get(prefix + key) ?? "").trim();
  return {
    medicationName: value("medicationName"),
    dose: value("dose"),
    frequency: value("frequency"),
    duration: value("duration"),
    instructions: value("instructions") || null,
  };
}

export function validateMedicationBatch(fields: FormData, rowIds: number[]): string | undefined {
  const names = new Set<string>();
  for (const id of rowIds) {
    const prefix = `medication-${id}-`;
    for (const { key, max } of itemFields) {
      const value = String(fields.get(prefix + key) ?? "");
      if (!value.trim()) return "errors.required";
      if (value.length > max) return "errors.validation";
    }
    const name = readMedication(fields, prefix).medicationName.toLowerCase();
    if (names.has(name)) return "errors.duplicate";
    names.add(name);
  }
}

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
