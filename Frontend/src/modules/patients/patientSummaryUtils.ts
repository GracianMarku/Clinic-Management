import type { PatientSummaryRequest } from "./sdk/patientsTypes";

export const summaryPeriods = ["all", "3", "6", "12", "custom"] as const;
export type SummaryPeriod = (typeof summaryPeriods)[number];
type SummaryDates = Pick<PatientSummaryRequest, "fromDate" | "toDate">;

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function summaryDates(period: SummaryPeriod, from: string, to: string, now = new Date()): SummaryDates | null {
  if (period === "all") return { fromDate: null, toDate: null };
  if (period === "custom") {
    if (!isCalendarDate(from) || !isCalendarDate(to) || from > to || to === "9999-12-31") return null;
    return { fromDate: from, toDate: to };
  }

  const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const start = new Date(Date.UTC(now.getFullYear(), now.getMonth() - Number(period), 1));
  const lastDay = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
  start.setUTCDate(Math.min(now.getDate(), lastDay));
  return { fromDate: start.toISOString().slice(0, 10), toDate: today.toISOString().slice(0, 10) };
}
