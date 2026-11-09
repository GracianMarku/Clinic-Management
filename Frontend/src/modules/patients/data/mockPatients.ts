import type { Patient } from "../types";

// Entirely fictional fixtures; email and registration date are UI-only demo metadata.
export const demoReferenceDate = "2026-11-09";
export const mockPatients: Patient[] = [
  { id: "PT-1248", firstName: "Isla", lastName: "Brooks", dateOfBirth: "1994-03-18", gender: "female", phone: "+355 00 000 0101", email: "isla.brooks@example.com", address: "24 Demo Street, Tirana", notes: "", registeredAt: "2026-11-09", allergies: [{ allergen: "Penicillin" }] },
  { id: "PT-1247", firstName: "Lucas", lastName: "Hayes", dateOfBirth: "1987-07-22", gender: "male", phone: "+355 00 000 0102", email: "lucas.hayes@example.com", address: "", notes: "", registeredAt: "2026-11-09", allergies: [] },
  { id: "PT-1246", firstName: "Mia", lastName: "Sullivan", dateOfBirth: "2001-11-05", gender: "female", phone: "+355 00 000 0103", email: "mia.sullivan@example.com", address: "", notes: "", registeredAt: "2026-11-08", allergies: [] },
  { id: "PT-1245", firstName: "Oliver", lastName: "Lane", dateOfBirth: "1976-01-30", gender: "male", phone: "+355 00 000 0104", email: "oliver.lane@example.com", address: "", notes: "", registeredAt: "2026-11-07", allergies: [] },
  { id: "PT-1244", firstName: "Olivia", lastName: "Bennett", dateOfBirth: "1990-06-12", gender: "female", phone: "+355 00 000 0105", email: "olivia.bennett@example.com", address: "8 Sample Avenue, Tirana", notes: "", registeredAt: "2026-11-04", allergies: [{ allergen: "Latex" }] },
  { id: "PT-1243", firstName: "Noah", lastName: "Mitchell", dateOfBirth: "1982-09-24", gender: "male", phone: "+355 00 000 0106", email: "noah.mitchell@example.com", address: "", notes: "", registeredAt: "2026-11-02", allergies: [] },
  { id: "PT-1242", firstName: "Amelia", lastName: "Foster", dateOfBirth: "1998-04-09", gender: "female", phone: "+355 00 000 0107", email: "amelia.foster@example.com", address: "", notes: "", registeredAt: "2026-10-29", allergies: [] },
  { id: "PT-1241", firstName: "Ethan", lastName: "Parker", dateOfBirth: "1969-12-16", gender: "male", phone: "+355 00 000 0108", email: "ethan.parker@example.com", address: "", notes: "", registeredAt: "2026-10-25", allergies: [] },
  { id: "PT-1240", firstName: "Aria", lastName: "Reed", dateOfBirth: "2005-08-03", gender: "female", phone: "+355 00 000 0109", email: "aria.reed@example.com", address: "", notes: "", registeredAt: "2026-10-21", allergies: [] },
  { id: "PT-1239", firstName: "Leo", lastName: "Warren", dateOfBirth: "1992-02-14", gender: "male", phone: "+355 00 000 0110", email: "leo.warren@example.com", address: "", notes: "", registeredAt: "2026-10-17", allergies: [] },
];
