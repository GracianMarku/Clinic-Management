import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { apiSessionExpiry } from "@/lib/apiClient";
import { getPatients } from "../../patients/sdk/patientsApi";
import { getVisits } from "../../visits/sdk/visitsApi";
import { DocumentsContext, useDocumentResource } from "../hooks/useDocuments";
import * as api from "../sdk/documentsApi";

async function loadVisits(signal: AbortSignal) {
  return new Map((await getVisits(signal)).map(({ visitId, patientId }) => [visitId, { visitId, patientId }]));
}

async function loadPatients(signal: AbortSignal) {
  return new Map((await getPatients(signal)).map(({ patientId, firstName, lastName }) => [patientId, firstName + " " + lastName]));
}

function DocumentsState() {
  const documents = useDocumentResource(api.getDocuments);
  const visits = useDocumentResource(loadVisits);
  const patients = useDocumentResource(loadPatients);
  const [notice, setNotice] = useState<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function save<Result>(request: Promise<Result>, message: string) {
    const result = await request;
    if (mounted.current) {
      setNotice(message);
      documents.refresh();
    }
    return result;
  }

  return <DocumentsContext.Provider value={{
    documents, visits, patients, notice,
    updateDocument: (id, dto) => save(api.updateDocument(id, dto), "feedback.updated"),
    deleteDocument: (id) => save(api.deleteDocument(id), "feedback.deleted"),
  }}><Outlet /></DocumentsContext.Provider>;
}

export default function DocumentsProvider() {
  const expiry = apiSessionExpiry();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expiry) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);
  return expiry && !expired ? <DocumentsState /> : <Navigate to="/login" replace />;
}
