import { useSelector } from "react-redux";

import type { RootState } from "../../../app/store/store";

export const usePermission = () => {
  const adminUser = useSelector((state: RootState) => state.auth.adminUser);

  const permissions = adminUser?.permissions ?? [];

  const isSuperAdmin = adminUser?.role?.name === "SUPER_ADMIN";

  const hasPermission = (permission: string) => {
    if (isSuperAdmin) {
      return true;
    }

    return permissions.includes(permission);
  };

  const hasAnyPermission = (requiredPermissions: string[]) => {
    if (isSuperAdmin) {
      return true;
    }

    return requiredPermissions.some((permission) =>
      permissions.includes(permission),
    );
  };

  const hasAllPermissions = (requiredPermissions: string[]) => {
    if (isSuperAdmin) {
      return true;
    }

    return requiredPermissions.every((permission) =>
      permissions.includes(permission),
    );
  };

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isSuperAdmin,
  };
};
