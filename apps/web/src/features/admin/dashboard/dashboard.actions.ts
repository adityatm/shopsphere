import type { DashboardResponse } from "./dashboard.types";

export const DASHBOARD_FETCH_REQUEST = "dashboard/fetchRequest";
export const DASHBOARD_FETCH_SUCCESS = "dashboard/fetchSuccess";
export const DASHBOARD_FETCH_FAILURE = "dashboard/fetchFailure";

export const fetchDashboardRequest = () => ({
  type: DASHBOARD_FETCH_REQUEST as typeof DASHBOARD_FETCH_REQUEST,
});

export const fetchDashboardSuccess = (payload: DashboardResponse) => ({
  type: DASHBOARD_FETCH_SUCCESS as typeof DASHBOARD_FETCH_SUCCESS,
  payload,
});

export const fetchDashboardFailure = (error: string) => ({
  type: DASHBOARD_FETCH_FAILURE as typeof DASHBOARD_FETCH_FAILURE,
  payload: error,
});
