import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import type { AppDispatch, RootState } from "../../../app/store/store";
import { profileRequest } from "../auth.actions";

const AuthInitializer = () => {
  const dispatch = useDispatch<AppDispatch>();

  const { shopUser, shopAuthenticated, shopInitializing } = useSelector(
    (state: RootState) => state.auth,
  );

  useEffect(() => {
    if (!shopAuthenticated && !shopUser && shopInitializing) {
      dispatch(profileRequest());
    }
  }, [shopAuthenticated, shopUser, shopInitializing, dispatch]);

  return null;
};

export default AuthInitializer;
