import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet } from "react-router-dom";
import * as api from "../sdk/patientsApi";
import type { CreatePatientDto, Patient, UpdatePatientDto } from "../sdk/patientsTypes";
import { PatientsContext, patientsQueryKey } from "../hooks/usePatients";

export default function PatientsProvider({ children }: { children?: ReactNode }) {
  const queryClient = useQueryClient();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const listRequest = useRef<AbortController | null>(null);

  const refreshPatients = useCallback(async () => {
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getPatients(request.signal);
      if (!request.signal.aborted) setPatients(data);
    } catch (err: unknown) {
      if (!request.signal.aborted) setError(api.patientErrorKey(err));
    } finally {
      if (!request.signal.aborted) setIsLoading(false);
    }
  }, []);

  useEffect(() => () => { listRequest.current?.abort(); }, []);

  const createPatient = useCallback(async (dto: CreatePatientDto) => {
    const patient = await api.createPatient(dto);
    setNotice("success.created");
    const filters = { queryKey: patientsQueryKey, exact: true };
    void queryClient.cancelQueries(filters).then(() => queryClient.invalidateQueries(filters));
    await refreshPatients();
    return patient;
  }, [queryClient, refreshPatients]);

  const updatePatient = useCallback(async (id: number, dto: UpdatePatientDto) => {
    const patient = await api.updatePatient(id, dto);
    setNotice("success.updated");
    await refreshPatients();
    return patient;
  }, [refreshPatients]);

  const deletePatient = useCallback(async (id: number) => {
    await api.deletePatient(id);
    setNotice("success.deleted");
    await refreshPatients();
  }, [refreshPatients]);

  const value = useMemo(() => ({ patients, isLoading, error, notice, refreshPatients,
    getPatient: api.getPatient, createPatient, updatePatient, deletePatient }),
  [patients, isLoading, error, notice, refreshPatients, createPatient, updatePatient, deletePatient]);

  return <PatientsContext.Provider value={value}>{children ?? <Outlet />}</PatientsContext.Provider>;
}
