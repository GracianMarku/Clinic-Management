import { createContext, useContext } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Patient } from "../../patients/sdk/patientsTypes";
import type { Doctor } from "../../users/sdk/usersTypes";
import type { Appointment, AppointmentStatusAction, CreateAppointmentDto, UpdateAppointmentDto } from "../sdk/appointmentsTypes";

interface AppointmentsState {
  appointments: Appointment[];
  isLoading: boolean;
  error: string | null;
  notice: string | null;
  patients: Patient[];
  patientsLoading: boolean;
  patientsError: string | null;
  doctorsQuery: UseQueryResult<Doctor[]>;
  refreshAppointments: () => Promise<void>;
  refreshPatients: () => Promise<void>;
  getAppointment: (id: number, signal?: AbortSignal) => Promise<Appointment>;
  createAppointment: (dto: CreateAppointmentDto) => Promise<Appointment>;
  updateAppointment: (id: number, dto: UpdateAppointmentDto) => Promise<Appointment>;
  changeAppointmentStatus: (id: number, action: AppointmentStatusAction) => Promise<void>;
  deleteAppointment: (id: number) => Promise<void>;
}

export const AppointmentsContext = createContext<AppointmentsState | null>(null);
export function useAppointments(): AppointmentsState {
  const context = useContext(AppointmentsContext);
  if (!context) throw new Error("useAppointments must be used inside AppointmentsProvider");
  return context;
}
