export const documentTypeValues = { Lab: 1, Imaging: 2, Report: 3, Referral: 4, Other: 5 } as const;
export type DocumentType = keyof typeof documentTypeValues;
export const documentTypes = Object.keys(documentTypeValues) as DocumentType[];

export interface UpdateDocumentDto {
  patientId: number;
  visitId: number | null;
  type: (typeof documentTypeValues)[DocumentType];
  description: string | null;
}

export interface CreateDocumentDto extends UpdateDocumentDto {
  file: File;
}

export interface DocumentUploadReceipt {
  documentId: number;
  uploadedAt: string;
}

export interface DocumentMetadata extends DocumentUploadReceipt {
  patientId: number;
  patientFullName: string;
  visitId: number | null;
  type: string | number;
  description: string | null;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export type MedicalFindingStatus = "High" | "Low" | "WithinRange" | "Unknown";

export interface MedicalFinding {
  testName: string;
  value: string;
  unit: string | null;
  referenceRange: string | null;
  reportedFlag: string | null;
  status: MedicalFindingStatus;
  explanation: string;
  sourcePage: number;
}

export interface MedicalAnalysis {
  documentType: string;
  summary: string;
  findings: MedicalFinding[];
  observations: string[];
  suggestionsForDoctor: string[];
  limitations: string[];
}

export interface ProcessingWarning {
  pageNumber: number;
  message: string;
}

export interface MedicalDocumentAnalysis {
  documentId: number;
  totalPageCount: number;
  analysis: MedicalAnalysis;
  processingWarnings: ProcessingWarning[];
}
