import { usePermissions } from "@/modules/auth/hooks/usePermissions";
import { useQuery } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import { getPatients } from "../../patients/sdk/patientsApi";
import { getVisits } from "../../visits/sdk/visitsApi";
import * as api from "../sdk/documentsApi";

export const documentsQueryKey = ["documents", "list"] as const;
export const documentQueryKey = (id: number) => ["documents", "detail", id] as const;

export function useDocumentList() {
  return useQuery({ queryKey: documentsQueryKey, queryFn: ({ signal }) => api.getDocuments(signal) });
}

export function useDocument(id: number) {
  return useQuery({ queryKey: documentQueryKey(id), queryFn: ({ signal }) => api.getDocument(id, signal), retry: false });
}

export function useDocumentReferences() {
  const can = usePermissions();
  const patients = useQuery({ queryKey: ["documents", "patients"], queryFn: ({ signal }) => getPatients(signal) });
  const visits = useQuery({ queryKey: ["documents", "visits"], enabled: can("visits.read"), queryFn: ({ signal }) => getVisits(signal) });
  return { patients, visits };
}

export function useDocumentPreview(id: number) {
  return useQuery({
    queryKey: ["documents", "preview", id],
    queryFn: ({ signal }) => api.getDocumentPreview(id, signal),
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
}

interface DocumentsState {
  notice: string | null;
  uploadDocument: typeof api.uploadDocument;
  updateDocument: typeof api.updateDocument;
  deleteDocument: typeof api.deleteDocument;
}

export const DocumentsContext = createContext<DocumentsState | null>(null);

export function useDocuments(): DocumentsState {
  const context = useContext(DocumentsContext);
  if (!context) throw new Error("useDocuments must be used within DocumentsProvider");
  return context;
}
