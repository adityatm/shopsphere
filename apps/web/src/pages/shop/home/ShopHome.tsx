import { useDispatch } from "react-redux";

import type { AppDispatch } from "../../../app/store/store";
import { logoutRequest } from "../../../features/auth/auth.actions";

const ShopHome = () => {
  const dispatch = useDispatch<AppDispatch>();

  const handleLogout = () => {
    dispatch(logoutRequest());
  };

  return (
    <main>
      <h1>ShopSphere</h1>

      <p>Welcome to ShopSphere.</p>

      <button type="button" onClick={handleLogout}>
        Logout
      </button>
    </main>
  );
};

export default ShopHome;
