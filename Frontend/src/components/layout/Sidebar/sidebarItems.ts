import {
  CalendarDays, ClipboardCheck, FileText, LayoutDashboard,
  Pill, Settings, UserRound, UsersRound, type LucideIcon,
} from "lucide-react";

export const sidebarItems: { labelKey: string; path: string; icon: LucideIcon }[] = [
  { labelKey: "navigation.dashboard", path: "/dashboard", icon: LayoutDashboard },
  { labelKey: "navigation.patients", path: "/patients", icon: UserRound },
  { labelKey: "navigation.appointments", path: "/appointments", icon: CalendarDays },
  { labelKey: "navigation.visits", path: "/visits", icon: ClipboardCheck },
  { labelKey: "navigation.prescriptions", path: "/prescriptions", icon: Pill },
  { labelKey: "navigation.documents", path: "/documents", icon: FileText },
  { labelKey: "navigation.users", path: "/users", icon: UsersRound },
  { labelKey: "navigation.settings", path: "/settings", icon: Settings },
];
