import axios from "axios";
import apiClient from "@/lib/apiClient";
import type { CreateDocumentDto, DocumentMetadata, ReadDocumentDto, UpdateDocumentDto } from "./documentsTypes";

const path = "/api/Document";

function toMetadata({ documentId, visitId, uploadedAt, type, description, fileName, contentType, sizeBytes }: ReadDocumentDto): DocumentMetadata {
  return { documentId, visitId, uploadedAt, type, description, fileName, contentType, sizeBytes };
}

export async function getDocuments(signal?: AbortSignal): Promise<DocumentMetadata[]> {
  return (await apiClient.get<ReadDocumentDto[]>(path, { signal })).data.map(toMetadata);
}

export async function getDocument(id: number, signal?: AbortSignal): Promise<DocumentMetadata> {
  return toMetadata((await apiClient.get<ReadDocumentDto>(path + "/" + id, { signal })).data);
}

export async function createDocumentMetadata(dto: CreateDocumentDto): Promise<DocumentMetadata> {
  return toMetadata((await apiClient.post<ReadDocumentDto>(path, dto)).data);
}

export async function updateDocument(id: number, dto: UpdateDocumentDto): Promise<DocumentMetadata> {
  return toMetadata((await apiClient.put<ReadDocumentDto>(path + "/" + id, dto)).data);
}

export async function deleteDocument(id: number): Promise<void> {
  await apiClient.delete<void>(path, { params: { id } });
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
    default: return "errors.request";
  }
}
