// Fictional UI fixtures only. No real patient or clinic information.
export const demoDate = "2026-11-09";
export const upcomingAppointmentTotal = 42;

export const dashboardStats = [
  { value: 1248, icon: "patients" },
  { value: 24, icon: "appointments" },
  { value: 18, icon: "visits" },
  { value: upcomingAppointmentTotal, icon: "upcoming" },
] as const;

export type AppointmentStatus = "confirmed" | "pending" | "checkedIn";

export interface Appointment {
  id: string;
  patient: string;
  reason: "checkup" | "followup" | "wellness" | "consultation";
  date: string;
  time: string;
  doctor: string;
  status: AppointmentStatus;
}

export const upcomingAppointments: Appointment[] = [
  { id: "APT-001", patient: "Olivia Bennett", reason: "checkup", date: "2026-11-09", time: "14:00", doctor: "Dr. Maya Collins", status: "checkedIn" },
  { id: "APT-002", patient: "Noah Mitchell", reason: "followup", date: "2026-11-09", time: "14:30", doctor: "Dr. James Morgan", status: "confirmed" },
  { id: "APT-003", patient: "Amelia Foster", reason: "wellness", date: "2026-11-09", time: "15:00", doctor: "Dr. Maya Collins", status: "pending" },
  { id: "APT-004", patient: "Ethan Parker", reason: "consultation", date: "2026-11-09", time: "15:30", doctor: "Dr. Sofia Reed", status: "confirmed" },
  { id: "APT-005", patient: "Isla Brooks", reason: "followup", date: "2026-11-10", time: "09:00", doctor: "Dr. James Morgan", status: "confirmed" },
];

export const recentPatients = [
  { id: "PT-1248", name: "Isla Brooks", email: "isla.brooks@example.com", registered: "2026-11-09" },
  { id: "PT-1247", name: "Lucas Hayes", email: "lucas.hayes@example.com", registered: "2026-11-09" },
  { id: "PT-1246", name: "Mia Sullivan", email: "mia.sullivan@example.com", registered: "2026-11-08" },
  { id: "PT-1245", name: "Oliver Lane", email: "oliver.lane@example.com", registered: "2026-11-07" },
];
