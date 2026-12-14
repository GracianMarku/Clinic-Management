import axios from "axios";
import i18n from "@/i18n/i18n";
import apiClient from "@/lib/apiClient";
import { authRequestSignal } from "@/modules/auth/authSession";
import type {
  CreateDocumentDto, DocumentMetadata, DocumentUploadReceipt, MedicalDocumentAnalysis, UpdateDocumentDto,
} from "./documentsTypes";

const path = "/api/Document";
const activeAnalyses = new WeakMap<AbortSignal, Map<string, Promise<MedicalDocumentAnalysis>>>();

export async function getDocuments(signal?: AbortSignal): Promise<DocumentMetadata[]> {
  return (await apiClient.get<DocumentMetadata[]>(path, { signal })).data;
}

export async function getDocument(id: number, signal?: AbortSignal): Promise<DocumentMetadata> {
  return (await apiClient.get<DocumentMetadata>(`${path}/${id}`, { signal })).data;
}

export async function uploadDocument(dto: CreateDocumentDto): Promise<DocumentUploadReceipt> {
  const form = new FormData();
  form.append("PatientId", String(dto.patientId));
  if (dto.visitId !== null) form.append("VisitId", String(dto.visitId));
  form.append("Type", String(dto.type));
  form.append("Description", dto.description ?? "");
  form.append("File", dto.file);
  return (await apiClient.postForm<DocumentUploadReceipt>(path, form)).data;
}

export async function updateDocument(id: number, dto: UpdateDocumentDto): Promise<DocumentMetadata> {
  return (await apiClient.put<DocumentMetadata>(`${path}/${id}`, dto)).data;
}

export async function deleteDocument(id: number): Promise<void> {
  await apiClient.delete<void>(`${path}/${id}`);
}

export async function getDocumentPreview(id: number, signal?: AbortSignal): Promise<Blob> {
  return (await apiClient.get<Blob>(`${path}/${id}/preview`, { responseType: "blob", signal })).data;
}

export async function downloadDocument(id: number): Promise<Blob> {
  return (await apiClient.get<Blob>(`${path}/${id}/download`, { responseType: "blob" })).data;
}

export function analyzeDocument(documentId: number): Promise<MedicalDocumentAnalysis> {
  const language = i18n.resolvedLanguage === "en" ? "en" : "al";
  const analysisKey = `${documentId}:${language}`;
  const signal = authRequestSignal();
  let pending = activeAnalyses.get(signal);
  if (!pending) {
    pending = new Map();
    activeAnalyses.set(signal, pending);
  }
  const existing = pending.get(analysisKey);
  if (existing) return existing;

  // Leave time for both document processing and the backend's inference deadline.
  const request = apiClient.post<MedicalDocumentAnalysis>(`${path}/${documentId}/analyze`, undefined, {
    params: { language }, signal, timeout: 240_000,
  })
    .then(({ data }) => data)
    .finally(() => pending.delete(analysisKey));
  pending.set(analysisKey, request);
  return request;
}

export function analysisErrorKey(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") return "analysis.errors.timeout";
    switch (error.response?.status) {
      case 400: return "analysis.errors.document";
      case 413: return "analysis.errors.size";
      case 502: return "analysis.errors.response";
      case 503: return "analysis.errors.unavailable";
      case 504: return "analysis.errors.timeout";
    }
  }
  return documentErrorKey(error);
}

export function documentErrorKey(error: unknown): string {
  if (!axios.isAxiosError<unknown>(error)) return "errors.request";
  if (!error.response) return "errors.network";
  switch (error.response.status) {
    case 400: return "errors.validation";
    case 401: return "errors.unauthorized";
    case 403: return "errors.forbidden";
    case 404: return "errors.notFound";
    case 409: return "errors.conflict";
    case 413: return "validation.fileSize";
    case 415: return "errors.unsupportedRequest";
    default: return "errors.request";
  }
}
