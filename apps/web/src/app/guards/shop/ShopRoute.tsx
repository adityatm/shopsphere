import { Navigate, Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { useEffect } from "react";

import type { AppDispatch, RootState } from "../../store/store";
import { profileRequest } from "../../../features/auth/auth.actions";

const ShopRoute = () => {
  const dispatch = useDispatch<AppDispatch>();

  const { shopUser, shopAuthenticated, shopInitializing } = useSelector(
    (state: RootState) => state.auth,
  );

  // ============================================================
  // SHOP SESSION INITIALIZATION
  // ============================================================

  useEffect(() => {
    if (shopInitializing) {
      dispatch(profileRequest());
    }
  }, [shopInitializing, dispatch]);

  // ============================================================
  // CHECKING SHOP SESSION
  // ============================================================

  if (shopInitializing) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Checking authentication...
      </div>
    );
  }

  // ============================================================
  // NOT AUTHENTICATED
  // ============================================================

  if (!shopAuthenticated || !shopUser) {
    return <Navigate to="/shop/login" replace />;
  }

  return <Outlet />;
};

export default ShopRoute;
