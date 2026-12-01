import { hasPermission, type Permission } from "../permissions";
import { useAuthSession } from "./useAuthSession";

export function useCanManageClinicalRecord() {
  const session = useAuthSession();
  return (permission: Permission, doctorId?: string) =>
    hasPermission(session?.role, permission) &&
    (hasPermission(session?.role, "clinical.manageAny") || Boolean(doctorId && doctorId === session?.identityId));
}

export function usePermissions() {
  const session = useAuthSession();
  return (permission: Permission) => hasPermission(session?.role, permission);
}
