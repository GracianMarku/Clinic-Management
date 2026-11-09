import type { Appointment } from "../types";

export const mockPatients = [
  { id: 1248, name: "Isla Brooks" }, { id: 1247, name: "Lucas Hayes" },
  { id: 1246, name: "Mia Sullivan" }, { id: 1245, name: "Oliver Lane" },
  { id: 1244, name: "Olivia Bennett" }, { id: 1243, name: "Noah Mitchell" },
  { id: 1242, name: "Amelia Foster" }, { id: 1241, name: "Ethan Parker" },
];
export const mockDoctors = [
  { id: "demo-maya", name: "Dr. Maya Collins" },
  { id: "demo-james", name: "Dr. James Morgan" },
  { id: "demo-sofia", name: "Dr. Sofia Reed" },
];

// Fictional appointments relative to the day the demo is opened, in clinic-local time.
export const demoNow = new Date();
function atDay(offset: number, time: string) {
  const date = new Date(demoNow.getFullYear(), demoNow.getMonth(), demoNow.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${time}`;
}
export const mockAppointments: Appointment[] = [
  { id: "APT-101", patientId: 1248, doctorId: "demo-maya", startTime: atDay(0, "09:00"), endTime: atDay(0, "09:30"), status: 3, reason: "Routine check-up", notes: "" },
  { id: "APT-102", patientId: 1247, doctorId: "demo-james", startTime: atDay(0, "10:00"), endTime: atDay(0, "10:30"), status: 2, reason: "Follow-up consultation", notes: "" },
  { id: "APT-103", patientId: 1246, doctorId: "demo-sofia", startTime: atDay(0, "14:00"), endTime: atDay(0, "14:45"), status: 1, reason: "Annual wellness visit", notes: "" },
  { id: "APT-104", patientId: 1245, doctorId: "demo-maya", startTime: atDay(0, "16:00"), endTime: atDay(0, "16:30"), status: 4, reason: "General consultation", notes: "" },
  { id: "APT-105", patientId: 1244, doctorId: "demo-james", startTime: atDay(1, "09:00"), endTime: atDay(1, "09:30"), status: 1, reason: "Routine check-up", notes: "" },
  { id: "APT-106", patientId: 1243, doctorId: "demo-sofia", startTime: atDay(1, "11:00"), endTime: atDay(1, "11:30"), status: 1, reason: "Follow-up consultation", notes: "" },
  { id: "APT-107", patientId: 1242, doctorId: "demo-maya", startTime: atDay(2, "10:00"), endTime: atDay(2, "10:30"), status: 1, reason: "Annual wellness visit", notes: "" },
  { id: "APT-108", patientId: 1241, doctorId: "demo-james", startTime: atDay(4, "15:00"), endTime: atDay(4, "15:30"), status: 1, reason: "General consultation", notes: "" },
  { id: "APT-109", patientId: 1248, doctorId: "demo-sofia", startTime: atDay(-1, "09:00"), endTime: atDay(-1, "09:30"), status: 5, reason: "Routine check-up", notes: "" },
  { id: "APT-110", patientId: 1247, doctorId: "demo-maya", startTime: atDay(-3, "10:00"), endTime: atDay(-3, "10:30"), status: 3, reason: "Follow-up consultation", notes: "" },
  { id: "APT-111", patientId: 1246, doctorId: "demo-james", startTime: atDay(8, "09:00"), endTime: atDay(8, "09:30"), status: 4, reason: "General consultation", notes: "" },
  { id: "APT-112", patientId: 1245, doctorId: "demo-sofia", startTime: atDay(32, "11:00"), endTime: atDay(32, "11:45"), status: 1, reason: "Annual wellness visit", notes: "" },
];
