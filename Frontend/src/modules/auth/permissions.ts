export const roles = ["Admin", "Doctor", "Receptionist", "Patient"] as const;
export type Role = (typeof roles)[number];
export type StaffRole = Exclude<Role, "Patient">;
export const staffRoles = roles.filter((role): role is StaffRole => role !== "Patient");

const staff = [
  "dashboard.access", "patients.access", "patients.read",
  "appointments.access", "appointments.read", "doctors.read",
] as const;

const frontDesk = [
  "patients.create", "patients.update", "patients.accounts.create",
  "appointments.create", "appointments.update", "appointments.cancel",
  "appointments.checkIn", "appointments.noShow",
  "appointmentRequests.manage",
] as const;

const clinical = [
  "patients.notes.read", "appointments.notes.read",
  "visits.access", "visits.read", "visits.create", "visits.update", "visits.delete",
  "prescriptions.access", "prescriptions.read", "prescriptions.create",
  "prescriptions.update", "prescriptions.delete", "prescriptions.release",
  "prescriptionItems.read", "prescriptionItems.create", "prescriptionItems.update", "prescriptionItems.delete",
  "allergies.access", "allergies.read", "allergies.create", "allergies.update", "allergies.delete",
  "documents.access", "documents.read", "documents.preview", "documents.download", "documents.analyze",
  "aiSummary.access", "aiSummary.generate",
] as const;

const rolePermissions = {
  Admin: [
    ...staff, ...frontDesk, ...clinical, "documents.upload",
    "patients.delete", "patients.notes.write", "appointments.delete", "appointments.notes.write",
    "documents.update", "documents.delete", "clinical.manageAny",
    "users.access", "users.read", "users.create", "users.update", "users.delete", "users.appointments.read",
  ],
  Doctor: [...staff, ...clinical, "documents.upload"],
  Receptionist: [...staff, ...frontDesk, "documents.upload"],
  Patient: ["portal.access", "portal.visits.read", "portal.prescriptions.read"],
} as const satisfies Record<Role, readonly string[]>;

export type Permission = (typeof rolePermissions)[Role][number];

export function sessionHome(role: Role) {
  return role === "Patient" ? "/portal/visits" : "/dashboard";
}

export function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value);
}

export function hasPermission(role: unknown, permission: unknown): boolean {
  return isRole(role) && rolePermissions[role].some((allowed) => allowed === permission);
}
