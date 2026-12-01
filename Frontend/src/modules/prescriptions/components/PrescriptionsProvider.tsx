import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { apiSessionExpiry } from "@/lib/apiClient";
import { getPatients } from "../../patients/sdk/patientsApi";
import { getVisits } from "../../visits/sdk/visitsApi";
import { PrescriptionsContext, usePrescriptionResource, type VisitReference } from "../hooks/usePrescriptions";
import * as items from "../sdk/prescriptionItemsApi";
import * as api from "../sdk/prescriptionsApi";

async function loadVisits(signal: AbortSignal): Promise<Map<number, VisitReference>> {
  return new Map((await getVisits(signal)).map(({ visitId, patientId, visitDate, doctorId, status }) => [visitId, { visitId, patientId, visitDate, doctorId, status }]));
}

async function loadPatients(signal: AbortSignal): Promise<Map<number, string>> {
  return new Map((await getPatients(signal)).map(({ patientId, firstName, lastName }) => [patientId, firstName + " " + lastName]));
}

function PrescriptionsState() {
  const prescriptions = usePrescriptionResource(api.getPrescriptions);
  const visits = usePrescriptionResource(loadVisits);
  const patients = usePrescriptionResource(loadPatients);
  const [notice, setNotice] = useState<string | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function save<Result>(request: Promise<Result>, message: string, refresh?: () => void) {
    const result = await request;
    if (mounted.current) {
      setNotice(message);
      refresh?.();
    }
    return result;
  }

  return <PrescriptionsContext.Provider value={{
    prescriptions, visits, patients, notice,
    createPrescription: (dto) => save(api.createPrescription(dto), "feedback.created", prescriptions.refresh),
    updatePrescription: (id, dto) => save(api.updatePrescription(id, dto), "feedback.updated", prescriptions.refresh),
    deletePrescription: (id) => save(api.deletePrescription(id), "feedback.deleted", prescriptions.refresh),
    releasePrescription: (id) => save(api.releasePrescription(id), "release.done", prescriptions.refresh),
    getPrescriptionItems: items.getPrescriptionItems,
    createPrescriptionItem: (dto) => save(items.createPrescriptionItem(dto), "feedback.itemCreated", prescriptions.refresh),
    updatePrescriptionItem: (id, dto) => save(items.updatePrescriptionItem(id, dto), "feedback.itemUpdated", prescriptions.refresh),
    deletePrescriptionItem: (id) => save(items.deletePrescriptionItem(id), "feedback.itemDeleted", prescriptions.refresh),
  }}><Outlet /></PrescriptionsContext.Provider>;
}

export default function PrescriptionsProvider() {
  const expiry = apiSessionExpiry();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expiry) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);
  return expiry && !expired ? <PrescriptionsState /> : <Navigate to="/login" replace />;
}
