import { isVisitId } from "../visits/visitUtils";
import type { VisitReference } from "./hooks/useDocuments";
import { documentTypes, type DocumentMetadata, type DocumentType, type UpdateDocumentDto } from "./sdk/documentsTypes";

export interface Filters { search: string; type: string; from: string; to: string }
export const blankFilters: Filters = { search: "", type: "", from: "", to: "" };

export function parseDocumentId(value?: string): number | null {
  const id = value && /^\d+$/.test(value) ? Number(value) : 0;
  return isVisitId(id) ? id : null;
}

export function isDocumentType(value: unknown): value is DocumentType {
  return documentTypes.some((type) => type === value);
}

export function readDocumentForm(fields: FormData): UpdateDocumentDto {
  const type = fields.get("type");
  const visitId = parseDocumentId(String(fields.get("visitId")));
  if (!isDocumentType(type) || visitId === null) throw new Error("Invalid document fields");
  return { visitId, type, description: String(fields.get("description") ?? "").trim() || null };
}

export function uploadDay(value: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value) || value.startsWith("0001-01-01") || !Number.isFinite(Date.parse(value))) return undefined;
  return value.slice(0, 10);
}

export function formatUploadDate(value: string, language: string, unavailable: string): string {
  const day = uploadDay(value);
  return day ? new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z")) : unavailable;
}

export function filterDocuments(documents: DocumentMetadata[], filters: Filters, visits?: Map<number, VisitReference>, patients?: Map<number, string>) {
  const query = filters.search.trim().toLocaleLowerCase();
  return documents.filter((document) => {
    const day = uploadDay(document.uploadedAt);
    const visit = visits?.get(document.visitId);
    const patient = visit && patients?.get(visit.patientId);
    return (!filters.type || document.type === filters.type)
      && (!filters.from || (day && day >= filters.from))
      && (!filters.to || (day && day <= filters.to))
      && (!query || [document.fileName, document.documentId, document.visitId, patient].some((field) => String(field ?? "").toLocaleLowerCase().includes(query)));
  }).sort((first, second) => (uploadDay(second.uploadedAt) ?? "").localeCompare(uploadDay(first.uploadedAt) ?? "") || second.documentId - first.documentId);
}
