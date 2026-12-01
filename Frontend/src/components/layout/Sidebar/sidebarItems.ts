import type { Permission } from "@/modules/auth/permissions";
import {
  CalendarDays, ClipboardCheck, FileText, LayoutDashboard,
  Pill, Upload, UserRound, UsersRound, type LucideIcon,
} from "lucide-react";

export const sidebarItems: { labelKey: string; path: string; icon: LucideIcon; permission: Permission; hideWith?: Permission }[] = [
  { labelKey: "navigation.dashboard", path: "/dashboard", permission: "dashboard.access", icon: LayoutDashboard },
  { labelKey: "navigation.patients", path: "/patients", permission: "patients.access", icon: UserRound },
  { labelKey: "navigation.appointments", path: "/appointments", permission: "appointments.access", icon: CalendarDays },
  { labelKey: "navigation.visits", path: "/visits", permission: "visits.access", icon: ClipboardCheck },
  { labelKey: "navigation.prescriptions", path: "/prescriptions", permission: "prescriptions.access", icon: Pill },
  { labelKey: "navigation.documents", path: "/documents", permission: "documents.access", icon: FileText },
  { labelKey: "navigation.users", path: "/users", permission: "users.access", icon: UsersRound },
  { labelKey: "navigation.uploadDocument", path: "/documents/upload", permission: "documents.upload", hideWith: "documents.access", icon: Upload },
];
