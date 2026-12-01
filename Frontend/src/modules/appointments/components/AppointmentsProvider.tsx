import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet } from "react-router-dom";
import { getPatients } from "../../patients/sdk/patientsApi";
import type { Patient } from "../../patients/sdk/patientsTypes";
import { useDoctors } from "../../users/hooks/useUsers";
import { AppointmentsContext } from "../hooks/useAppointments";
import * as api from "../sdk/appointmentsApi";
import type { Appointment, AppointmentStatusAction, CreateAppointmentDto, UpdateAppointmentDto } from "../sdk/appointmentsTypes";

export default function AppointmentsProvider() {
  const doctorsQuery = useDoctors();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [patientsError, setPatientsError] = useState<string | null>(null);
  const listRequest = useRef<AbortController | null>(null);
  const patientsRequest = useRef<AbortController | null>(null);

  const refreshAppointments = useCallback(async () => {
    listRequest.current?.abort();
    const request = new AbortController();
    listRequest.current = request;
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getAppointments(request.signal);
      if (!request.signal.aborted) setAppointments(data);
    } catch (err: unknown) {
      if (!request.signal.aborted) setError(api.appointmentErrorKey(err));
    } finally {
      if (!request.signal.aborted) setIsLoading(false);
    }
  }, []);

  const refreshPatients = useCallback(async () => {
    patientsRequest.current?.abort();
    const request = new AbortController();
    patientsRequest.current = request;
    setPatientsLoading(true);
    setPatientsError(null);
    try {
      const data = await getPatients(request.signal);
      if (!request.signal.aborted) setPatients(data);
    } catch (err: unknown) {
      if (!request.signal.aborted) setPatientsError(api.appointmentErrorKey(err));
    } finally {
      if (!request.signal.aborted) setPatientsLoading(false);
    }
  }, []);

  useEffect(() => () => { listRequest.current?.abort(); patientsRequest.current?.abort(); }, []);

  const createAppointment = useCallback(async (dto: CreateAppointmentDto) => {
    const created = await api.createAppointment(dto);
    setNotice("feedback.created");
    await refreshAppointments();
    return created;
  }, [refreshAppointments]);

  const updateAppointment = useCallback(async (id: number, dto: UpdateAppointmentDto) => {
    const updated = await api.updateAppointment(id, dto);
    setNotice("feedback.updated");
    await refreshAppointments();
    return updated;
  }, [refreshAppointments]);

  const changeAppointmentStatus = useCallback(async (id: number, action: AppointmentStatusAction) => {
    await api.changeAppointmentStatus(id, action);
    setNotice(`transitions.${action}.done`);
    await refreshAppointments();
  }, [refreshAppointments]);

  const deleteAppointment = useCallback(async (id: number) => {
    await api.deleteAppointment(id);
    setNotice("feedback.deleted");
    await refreshAppointments();
  }, [refreshAppointments]);

  const value = useMemo(() => ({ appointments, isLoading, error, notice, patients, patientsLoading,
    patientsError, doctorsQuery, refreshAppointments, refreshPatients, getAppointment: api.getAppointment,
    createAppointment, updateAppointment, deleteAppointment, changeAppointmentStatus }),
  [appointments, isLoading, error, notice, patients, patientsLoading, patientsError, doctorsQuery,
    refreshAppointments, refreshPatients, createAppointment, updateAppointment, deleteAppointment, changeAppointmentStatus]);

  return <AppointmentsContext.Provider value={value}><Outlet /></AppointmentsContext.Provider>;
}
