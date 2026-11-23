export const documentTypes = ["Lab", "Imaging", "Report", "Referral", "Other"] as const;
export type DocumentType = (typeof documentTypes)[number];

export interface CreateDocumentDto {
  visitId: number;
  type: DocumentType;
  description: string | null;
}

export type UpdateDocumentDto = CreateDocumentDto;

interface ReadDocumentDto {
  documentId: number;
  visitId: number;
  uploadedAt: string;
  type: string;
  description: string | null;
  fileName: string;
  storedFileName: string;
  contentType: string;
  sizeBytes: number;
}

export type DocumentMetadata = Omit<ReadDocumentDto, "storedFileName">;
export type { ReadDocumentDto };
