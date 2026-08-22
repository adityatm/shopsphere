import { call, put, takeLatest } from "redux-saga/effects";

import {
  AUTH_LOGIN_REQUEST,
  AUTH_ADMIN_LOGIN_REQUEST,
  AUTH_PROFILE_REQUEST,
  AUTH_ADMIN_PROFILE_REQUEST,
  AUTH_LOGOUT_REQUEST,
  AUTH_ADMIN_LOGOUT_REQUEST,
  loginSuccess,
  loginFailure,
  adminLoginSuccess,
  adminLoginFailure,
  profileSuccess,
  profileFailure,
  adminProfileSuccess,
  adminProfileFailure,
  logoutSuccess,
  logoutFailure,
  adminLogoutSuccess,
  adminLogoutFailure,
} from "./auth.actions";

import {
  loginApi,
  adminLoginApi,
  profileApi,
  adminProfileApi,
  logoutApi,
  adminLogoutApi,
} from "./auth.api";

import type { LoginResponse, AuthUser } from "./auth.types";

// ============================================================
// SHOP LOGIN
// ============================================================

function* loginSaga(
  action: ReturnType<typeof import("./auth.actions").loginRequest>,
) {
  try {
    const response = (yield call(loginApi, action.payload)) as LoginResponse;

    console.log("SHOP LOGIN RESPONSE:", response);

    yield put(loginSuccess(response));
  } catch (error: any) {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Login failed. Please try again.";

    yield put(loginFailure(message));
  }
}

// ============================================================
// ADMIN LOGIN
// ============================================================

function* adminLoginSaga(
  action: ReturnType<typeof import("./auth.actions").adminLoginRequest>,
) {
  try {
    const response = (yield call(
      adminLoginApi,
      action.payload,
    )) as LoginResponse;

    console.log("ADMIN LOGIN RESPONSE:", response);

    yield put(adminLoginSuccess(response));
  } catch (error: any) {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Admin login failed. Please try again.";

    yield put(adminLoginFailure(message));
  }
}

// ============================================================
// SHOP PROFILE
// ============================================================

function* profileSaga() {
  try {
    const user = (yield call(profileApi)) as AuthUser;

    console.log("SHOP PROFILE RESPONSE:", user);

    yield put(profileSuccess(user));
  } catch (error) {
    console.error("SHOP PROFILE ERROR:", error);

    yield put(profileFailure());
  }
}

// ============================================================
// ADMIN PROFILE
// ============================================================

function* adminProfileSaga() {
  try {
    const user = (yield call(adminProfileApi)) as AuthUser;

    console.log("ADMIN PROFILE RESPONSE:", user);

    yield put(adminProfileSuccess(user));
  } catch (error) {
    console.error("ADMIN PROFILE ERROR:", error);

    yield put(adminProfileFailure());
  }
}

// ============================================================
// SHOP LOGOUT
// ============================================================

function* logoutSaga() {
  try {
    yield call(logoutApi);

    yield put(logoutSuccess());
  } catch (error: any) {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Logout failed. Please try again.";

    yield put(logoutFailure(message));
  }
}

// ============================================================
// ADMIN LOGOUT
// ============================================================

function* adminLogoutSaga() {
  try {
    yield call(adminLogoutApi);

    yield put(adminLogoutSuccess());
  } catch (error: any) {
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Admin logout failed. Please try again.";

    yield put(adminLogoutFailure(message));
  }
}

// ============================================================
// ROOT SAGA
// ============================================================

export default function* authSaga() {
  // Shop
  yield takeLatest(AUTH_LOGIN_REQUEST, loginSaga);

  yield takeLatest(AUTH_PROFILE_REQUEST, profileSaga);

  yield takeLatest(AUTH_LOGOUT_REQUEST, logoutSaga);

  // Admin
  yield takeLatest(AUTH_ADMIN_LOGIN_REQUEST, adminLoginSaga);

  yield takeLatest(AUTH_ADMIN_PROFILE_REQUEST, adminProfileSaga);

  yield takeLatest(AUTH_ADMIN_LOGOUT_REQUEST, adminLogoutSaga);
}
