import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";

import type { AppDispatch, RootState } from "../../store/store";

import { adminProfileRequest } from "../../../features/auth/auth.actions";
import { isAdminRole } from "../../../constants/roles";

const AdminRoute = () => {
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();

  const { adminUser, adminAuthenticated, adminInitializing } = useSelector(
    (state: RootState) => state.auth,
  );

  useEffect(() => {
    if (!adminAuthenticated && adminInitializing) {
      dispatch(adminProfileRequest());
    }
  }, [adminAuthenticated, adminInitializing, dispatch]);

  // Checking admin session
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
        Checking admin authentication...
      </div>
    );
  }

  // No admin session
  if (!adminAuthenticated || !adminUser) {
    return (
      <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
    );
  }

  // Admin role validation
  if (!isAdminRole(adminUser.role?.name)) {
    return <Navigate to="/shop" replace />;
  }

  return <Outlet />;
};

export default AdminRoute;
