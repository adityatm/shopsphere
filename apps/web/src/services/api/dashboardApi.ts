import apiClient from "./apiClient";
import type { DashboardResponse } from "../../features/admin/dashboard/dashboard.types";

export const getDashboard = async (): Promise<DashboardResponse> => {
  const response = await apiClient.get<DashboardResponse>("/admin/dashboard");

  return response.data;
};
