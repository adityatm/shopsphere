import type { LoginPayload, LoginResponse, AuthUser } from "./auth.types";

// ============================================================
// SHOP LOGIN
// ============================================================

export const AUTH_LOGIN_REQUEST = "auth/loginRequest";
export const AUTH_LOGIN_SUCCESS = "auth/loginSuccess";
export const AUTH_LOGIN_FAILURE = "auth/loginFailure";

export const loginRequest = (payload: LoginPayload) => ({
  type: AUTH_LOGIN_REQUEST as typeof AUTH_LOGIN_REQUEST,
  payload,
});

export const loginSuccess = (payload: LoginResponse) => ({
  type: AUTH_LOGIN_SUCCESS as typeof AUTH_LOGIN_SUCCESS,
  payload,
});

export const loginFailure = (error: string) => ({
  type: AUTH_LOGIN_FAILURE as typeof AUTH_LOGIN_FAILURE,
  payload: error,
});

// ============================================================
// SHOP PROFILE
// ============================================================

export const AUTH_PROFILE_REQUEST = "auth/profileRequest";
export const AUTH_PROFILE_SUCCESS = "auth/profileSuccess";
export const AUTH_PROFILE_FAILURE = "auth/profileFailure";

export const profileRequest = () => ({
  type: AUTH_PROFILE_REQUEST as typeof AUTH_PROFILE_REQUEST,
});

export const profileSuccess = (user: AuthUser) => ({
  type: AUTH_PROFILE_SUCCESS as typeof AUTH_PROFILE_SUCCESS,
  payload: user,
});

export const profileFailure = () => ({
  type: AUTH_PROFILE_FAILURE as typeof AUTH_PROFILE_FAILURE,
});

// ============================================================
// SHOP LOGOUT
// ============================================================

export const AUTH_LOGOUT_REQUEST = "auth/logoutRequest";
export const AUTH_LOGOUT_SUCCESS = "auth/logoutSuccess";
export const AUTH_LOGOUT_FAILURE = "auth/logoutFailure";

export const logoutRequest = () => ({
  type: AUTH_LOGOUT_REQUEST as typeof AUTH_LOGOUT_REQUEST,
});

export const logoutSuccess = () => ({
  type: AUTH_LOGOUT_SUCCESS as typeof AUTH_LOGOUT_SUCCESS,
});

export const logoutFailure = (error: string) => ({
  type: AUTH_LOGOUT_FAILURE as typeof AUTH_LOGOUT_FAILURE,
  payload: error,
});

// ============================================================
// ADMIN LOGIN
// ============================================================

export const AUTH_ADMIN_LOGIN_REQUEST = "auth/adminLoginRequest";
export const AUTH_ADMIN_LOGIN_SUCCESS = "auth/adminLoginSuccess";
export const AUTH_ADMIN_LOGIN_FAILURE = "auth/adminLoginFailure";

export const adminLoginRequest = (payload: LoginPayload) => ({
  type: AUTH_ADMIN_LOGIN_REQUEST as typeof AUTH_ADMIN_LOGIN_REQUEST,
  payload,
});

export const adminLoginSuccess = (payload: LoginResponse) => ({
  type: AUTH_ADMIN_LOGIN_SUCCESS as typeof AUTH_ADMIN_LOGIN_SUCCESS,
  payload,
});

export const adminLoginFailure = (error: string) => ({
  type: AUTH_ADMIN_LOGIN_FAILURE as typeof AUTH_ADMIN_LOGIN_FAILURE,
  payload: error,
});

// ============================================================
// ADMIN PROFILE
// ============================================================

export const AUTH_ADMIN_PROFILE_REQUEST = "auth/adminProfileRequest";

export const AUTH_ADMIN_PROFILE_SUCCESS = "auth/adminProfileSuccess";

export const AUTH_ADMIN_PROFILE_FAILURE = "auth/adminProfileFailure";

export const adminProfileRequest = () => ({
  type: AUTH_ADMIN_PROFILE_REQUEST as typeof AUTH_ADMIN_PROFILE_REQUEST,
});

export const adminProfileSuccess = (user: AuthUser) => ({
  type: AUTH_ADMIN_PROFILE_SUCCESS as typeof AUTH_ADMIN_PROFILE_SUCCESS,
  payload: user,
});

export const adminProfileFailure = () => ({
  type: AUTH_ADMIN_PROFILE_FAILURE as typeof AUTH_ADMIN_PROFILE_FAILURE,
});

// ============================================================
// ADMIN LOGOUT
// ============================================================

export const AUTH_ADMIN_LOGOUT_REQUEST = "auth/adminLogoutRequest";

export const AUTH_ADMIN_LOGOUT_SUCCESS = "auth/adminLogoutSuccess";

export const AUTH_ADMIN_LOGOUT_FAILURE = "auth/adminLogoutFailure";

export const adminLogoutRequest = () => ({
  type: AUTH_ADMIN_LOGOUT_REQUEST as typeof AUTH_ADMIN_LOGOUT_REQUEST,
});

export const adminLogoutSuccess = () => ({
  type: AUTH_ADMIN_LOGOUT_SUCCESS as typeof AUTH_ADMIN_LOGOUT_SUCCESS,
});

export const adminLogoutFailure = (error: string) => ({
  type: AUTH_ADMIN_LOGOUT_FAILURE as typeof AUTH_ADMIN_LOGOUT_FAILURE,
  payload: error,
});
