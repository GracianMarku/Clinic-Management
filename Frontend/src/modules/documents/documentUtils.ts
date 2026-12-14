import { isVisitId } from "../visits/visitUtils";
import { documentTypes, documentTypeValues, type DocumentMetadata, type DocumentType } from "./sdk/documentsTypes";

export interface Filters { search: string; type: string; from: string; to: string }
export const blankFilters: Filters = { search: "", type: "", from: "", to: "" };

export const acceptedDocumentFiles = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
const maxFileBytes = 10 * 1024 * 1024;

export function parseDocumentId(value?: string): number | null {
  const id = value && /^\d+$/.test(value) ? Number(value) : 0;
  return isVisitId(id) ? id : null;
}

export function documentTypeName(value: unknown): DocumentType | undefined {
  return documentTypes.find((type) => type === value || documentTypeValues[type] === value);
}

export function validateDocumentFile(file: File) {
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return "validation.fileType";
  if (file.size === 0) return "validation.fileEmpty";
  if (file.size > maxFileBytes) return "validation.fileSize";
}

export function documentFileKind(contentType: string, fileName = "") {
  const mime = contentType?.split(";")[0].trim().toLowerCase();
  if (mime === "application/pdf" || /\.pdf$/i.test(fileName)) return "pdf";
  if (mime === "image/jpeg" || mime === "image/png" || /\.(jpe?g|png)$/i.test(fileName)) return "image";
  return "other";
}

export function canAnalyzeDocument({ contentType, fileName }: Pick<DocumentMetadata, "contentType" | "fileName">) {
  const mime = contentType?.toLowerCase();
  return (mime === "application/pdf" && /\.pdf$/i.test(fileName))
    || (mime === "image/png" && /\.png$/i.test(fileName))
    || (mime === "image/jpeg" && /\.jpe?g$/i.test(fileName));
}

export function formatFileSize(bytes: number, language: string, unavailable: string): string {
  if (!Number.isFinite(bytes) || bytes < 0) return unavailable;
  const units = ["byte", "kilobyte", "megabyte", "gigabyte"];
  const index = bytes ? Math.min(units.length - 1, Math.floor(Math.log10(Math.max(bytes, 1)) / 3)) : 0;
  return new Intl.NumberFormat(language, {
    style: "unit", unit: units[index], unitDisplay: "short", maximumFractionDigits: 1,
  }).format(bytes / (1000 ** index));
}

export function uploadDay(value: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value) || value.startsWith("0001-01-01") || !Number.isFinite(Date.parse(value))) return undefined;
  return value.slice(0, 10);
}

export function formatUploadDate(value: string, language: string, unavailable: string): string {
  const day = uploadDay(value);
  return day ? new Intl.DateTimeFormat(language, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z")) : unavailable;
}

function normalizeSearch(value: string) {
  return value.trim().toLocaleLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

export function filterDocuments(documents: DocumentMetadata[], filters: Filters) {
  const query = normalizeSearch(filters.search);
  return documents.filter((document) => {
    const day = uploadDay(document.uploadedAt);
    return (!filters.type || documentTypeName(document.type) === filters.type)
      && (!filters.from || (day && day >= filters.from))
      && (!filters.to || (day && day <= filters.to))
      && (!query || [document.fileName, document.patientFullName].some((field) => normalizeSearch(field ?? "").includes(query)));
  }).sort((first, second) => (uploadDay(second.uploadedAt) ?? "").localeCompare(uploadDay(first.uploadedAt) ?? "") || second.documentId - first.documentId);
}
