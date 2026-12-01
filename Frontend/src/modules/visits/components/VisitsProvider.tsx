import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { apiSessionExpiry } from "@/lib/apiClient";
import { getPatients } from "../../patients/sdk/patientsApi";
import { useDoctors } from "../../users/hooks/useUsers";
import { VisitsContext, useVisitResource } from "../hooks/useVisits";
import * as api from "../sdk/visitsApi";
import type { CreateVisitDto, UpdateVisitDto } from "../sdk/visitsTypes";

async function getPatientNames(signal: AbortSignal): Promise<ReadonlyMap<number, string>> {
  const patients = await getPatients(signal);
  return new Map(patients.map((patient) => [patient.patientId, `${patient.firstName} ${patient.lastName}`]));
}

function VisitsState() {
  const visits = useVisitResource(api.getVisits);
  const patients = useVisitResource(getPatientNames);
  const doctorsQuery = useDoctors();
  const [notice, setNotice] = useState<string | null>(null);
  const mounted = useRef(false);
  const refresh = visits.refresh;
  const refreshPatients = patients.refresh;

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const onSaved = useCallback((message: string) => {
    if (mounted.current) {
      setNotice(message);
      refresh();
      refreshPatients();
    }
  }, [refresh, refreshPatients]);

  async function createVisit(dto: CreateVisitDto) {
    const created = await api.createVisit(dto);
    onSaved("feedback.created");
    return created;
  }

  async function updateVisit(id: number, dto: UpdateVisitDto) {
    const updated = await api.updateVisit(id, dto);
    onSaved("feedback.updated");
    return updated;
  }

  async function deleteVisit(id: number) {
    await api.deleteVisit(id);
    onSaved("feedback.deleted");
  }

  return <VisitsContext.Provider value={{ visits, patients, doctorsQuery, notice, createVisit, updateVisit, deleteVisit }}>
    <Outlet />
  </VisitsContext.Provider>;
}

export default function VisitsProvider() {
  const expiry = apiSessionExpiry();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (!expiry) return;
    const timer = window.setTimeout(() => setExpired(true), Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiry]);

  return expiry && !expired ? <VisitsState /> : <Navigate to="/login" replace />;
}
