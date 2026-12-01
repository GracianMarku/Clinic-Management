import { Navigate, Outlet } from "react-router-dom";
import { useAuthSession } from "@/modules/auth/hooks/useAuthSession";
import { hasPermission, sessionHome, type Permission } from "@/modules/auth/permissions";

export default function RequirePermission({ permission }: { permission: Permission }) {
  const session = useAuthSession();
  if (!session) return <Navigate to="/login" replace />;
  if (!hasPermission(session.role, permission)) return <Navigate to={sessionHome(session.role)} replace />;
  return <Outlet />;
}
