import apiClient from "../../services/api/apiClient";

import type { LoginPayload, LoginResponse, AuthUser } from "./auth.types";

// ============================================================
// SHOP LOGIN
// ============================================================

export const loginApi = async (
  payload: LoginPayload,
): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>("/auth/login", payload);

  return response.data;
};

// ============================================================
// ADMIN LOGIN
// ============================================================

export const adminLoginApi = async (
  payload: LoginPayload,
): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>(
    "/auth/admin/login",
    payload,
  );

  return response.data;
};

// ============================================================
// SHOP PROFILE
// ============================================================

export const profileApi = async (): Promise<AuthUser> => {
  const response = await apiClient.get<AuthUser>("/auth/profile");

  return response.data;
};

// ============================================================
// ADMIN PROFILE
// ============================================================

export const adminProfileApi = async (): Promise<AuthUser> => {
  const response = await apiClient.get<AuthUser>("/auth/admin/profile");

  return response.data;
};

// ============================================================
// SHOP LOGOUT
// ============================================================

export const logoutApi = async (): Promise<void> => {
  await apiClient.post("/auth/logout");
};

// ============================================================
// ADMIN LOGOUT
// ============================================================

export const adminLogoutApi = async (): Promise<void> => {
  await apiClient.post("/auth/admin/logout");
};
