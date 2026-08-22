import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

import type { ReactNode } from "react";
import type { RootState } from "../../store/store";

interface PermissionRouteProps {
  permission: string;
  children: ReactNode;
}

const PermissionRoute = ({ permission, children }: PermissionRouteProps) => {
  const { adminUser, adminAuthenticated, adminInitializing } = useSelector(
    (state: RootState) => state.auth,
  );

  // ============================================================
  // CHECKING SESSION
  // ============================================================

  if (adminInitializing) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Checking permissions...
      </div>
    );
  }

  // ============================================================
  // NOT AUTHENTICATED
  // ============================================================

  if (!adminAuthenticated || !adminUser) {
    return <Navigate to="/admin/login" replace />;
  }

  // ============================================================
  // SUPER ADMIN
  // ============================================================

  if (adminUser.role?.name === "SUPER_ADMIN") {
    return <>{children}</>;
  }

  // ============================================================
  // PERMISSION CHECK
  // ============================================================

  const permissions = adminUser.permissions ?? [];

  if (!permissions.includes(permission)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <>{children}</>;
};

export default PermissionRoute;
