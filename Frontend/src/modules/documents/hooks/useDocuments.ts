import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { documentErrorKey, type deleteDocument, type updateDocument } from "../sdk/documentsApi";
import type { DocumentMetadata } from "../sdk/documentsTypes";

type State<Data> = { data?: Data; error?: string; loading: boolean };
type Resource<Data> = State<Data> & { refresh: () => void };
export interface VisitReference { visitId: number; patientId: number }

export function useDocumentResource<Data>(load: (signal: AbortSignal) => Promise<Data>): Resource<Data> {
  const [state, setState] = useState<State<Data>>({ loading: true });
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => {
    setState((previous) => ({ data: previous.data, loading: true }));
    setVersion((previous) => previous + 1);
  }, []);
  useEffect(() => {
    const request = new AbortController();
    void load(request.signal).then(
      (data) => { if (!request.signal.aborted) setState({ data, loading: false }); },
      (error: unknown) => { if (!request.signal.aborted) setState({ error: documentErrorKey(error), loading: false }); },
    );
    return () => request.abort();
  }, [load, version]);
  return { ...state, refresh };
}

interface DocumentsState {
  documents: Resource<DocumentMetadata[]>;
  visits: Resource<Map<number, VisitReference>>;
  patients: Resource<Map<number, string>>;
  notice: string | null;
  updateDocument: typeof updateDocument;
  deleteDocument: typeof deleteDocument;
}

export const DocumentsContext = createContext<DocumentsState | null>(null);

export function useDocuments(): DocumentsState {
  const context = useContext(DocumentsContext);
  if (!context) throw new Error("useDocuments must be used within DocumentsProvider");
  return context;
}
