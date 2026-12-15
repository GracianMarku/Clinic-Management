import type { Doctor } from "../../users/sdk/usersTypes";
import type { CreateAppointmentDto } from "./appointmentsTypes";

export type AIAppointmentCommandStatus =
  | "Availability" | "ClarificationRequired" | "DoctorNotFound" | "PatientNotFound"
  | "MultipleDoctors" | "MultiplePatients" | "UnsupportedAction" | "InvalidCommand"
  | "BookingPreview" | "SlotUnavailable";

export interface AIAppointmentCommandRequestDto {
  message: string;
}

export type AppointmentTranscriptionLanguage = "sq" | "en";

export interface AppointmentTranscriptionResponseDto {
  text: string;
}

export interface AppointmentAvailabilitySlotDto {
  startTime: string;
  endTime: string;
}

interface AIAppointmentPatientCandidateDto {
  patientId: number;
  fullName: string;
  dateOfBirth?: string | null;
}

export interface AIAppointmentBookingPreviewDto {
  patient: AIAppointmentPatientCandidateDto;
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  createRequest: CreateAppointmentDto;
}

export interface AIAppointmentCommandResponseDto {
  status: AIAppointmentCommandStatus;
  message: string | null;
  doctor: Doctor | null;
  fromDate: string | null;
  toDate: string | null;
  durationMinutes: number | null;
  slots: AppointmentAvailabilitySlotDto[] | null;
  doctorCandidates: Doctor[] | null;
  patientCandidates: AIAppointmentPatientCandidateDto[] | null;
  bookingPreview?: AIAppointmentBookingPreviewDto;
}
