import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import type { RootState, AppDispatch } from "../../../../app/store/store";
import { profileRequest } from "../../../../features/auth/auth.actions";

const GoogleSuccess = () => {
  const dispatch = useDispatch<AppDispatch>();

  const { user, initializing, isAuthenticated } = useSelector(
    (state: RootState) => state.auth,
  );

  useEffect(() => {
    dispatch(profileRequest());
  }, [dispatch]);

  if (initializing) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Signing you in...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/shop/login" replace />;
  }

  // Admin account Google se Shop me enter nahi kar sakta
  const role = user.role?.name;

  if (role === "SUPER_ADMIN" || role === "PRODUCT_MANAGER") {
    return <Navigate to="/admin/login" replace />;
  }

  return <Navigate to="/shop" replace />;
};

export default GoogleSuccess;
