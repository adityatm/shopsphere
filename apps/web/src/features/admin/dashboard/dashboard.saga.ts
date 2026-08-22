import { call, put, takeLatest } from "redux-saga/effects";

import { getDashboard } from "../../../services/api/dashboardApi";

import {
  DASHBOARD_FETCH_REQUEST,
  fetchDashboardSuccess,
  fetchDashboardFailure,
} from "./dashboard.actions";

import type { DashboardResponse } from "./dashboard.types";

function* fetchDashboardSaga(): Generator<unknown, void, DashboardResponse> {
  try {
    console.log("📊 DASHBOARD REQUEST STARTED");
    const data = yield call(getDashboard);
    console.log("📊 DASHBOARD API RESPONSE:", data);
    yield put(fetchDashboardSuccess(data));
  } catch (error: unknown) {
    console.error("❌ DASHBOARD API ERROR:", error);
    const message =
      error instanceof Error ? error.message : "Failed to fetch dashboard";

    yield put(fetchDashboardFailure(message));
  }
}

export default function* dashboardSaga() {
  yield takeLatest(DASHBOARD_FETCH_REQUEST, fetchDashboardSaga);
}
