import type { AuthState } from "./auth.types";

import {
  AUTH_LOGIN_REQUEST,
  AUTH_LOGIN_SUCCESS,
  AUTH_LOGIN_FAILURE,
  AUTH_PROFILE_REQUEST,
  AUTH_PROFILE_SUCCESS,
  AUTH_PROFILE_FAILURE,
  AUTH_LOGOUT_REQUEST,
  AUTH_LOGOUT_SUCCESS,
  AUTH_LOGOUT_FAILURE,
  AUTH_ADMIN_LOGIN_REQUEST,
  AUTH_ADMIN_LOGIN_SUCCESS,
  AUTH_ADMIN_LOGIN_FAILURE,
  AUTH_ADMIN_PROFILE_REQUEST,
  AUTH_ADMIN_PROFILE_SUCCESS,
  AUTH_ADMIN_PROFILE_FAILURE,
  AUTH_ADMIN_LOGOUT_REQUEST,
  AUTH_ADMIN_LOGOUT_SUCCESS,
  AUTH_ADMIN_LOGOUT_FAILURE,
} from "./auth.actions";

const initialState: AuthState = {
  // SHOP
  shopUser: null,
  shopAuthenticated: false,
  shopInitializing: true,

  // ADMIN
  adminUser: null,
  adminAuthenticated: false,
  adminInitializing: true,

  // COMMON
  loading: false,
  error: null,
};

const authReducer = (
  state: AuthState = initialState,
  action: any,
): AuthState => {
  switch (action.type) {
    // ============================================================
    // SHOP LOGIN
    // ============================================================

    case AUTH_LOGIN_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case AUTH_LOGIN_SUCCESS:
      return {
        ...state,
        loading: false,

        shopUser: action.payload.user,
        shopAuthenticated: true,
        shopInitializing: false,

        error: null,
      };

    case AUTH_LOGIN_FAILURE:
      return {
        ...state,
        loading: false,

        shopUser: null,
        shopAuthenticated: false,
        shopInitializing: false,

        error: action.payload,
      };

    // ============================================================
    // SHOP PROFILE
    // ============================================================

    case AUTH_PROFILE_REQUEST:
      return {
        ...state,
        shopInitializing: true,
        error: null,
      };

    case AUTH_PROFILE_SUCCESS:
      return {
        ...state,
        shopUser: action.payload,
        shopAuthenticated: true,
        shopInitializing: false,
        error: null,
      };

    case AUTH_PROFILE_FAILURE:
      return {
        ...state,
        shopUser: null,
        shopAuthenticated: false,
        shopInitializing: false,
      };

    // ============================================================
    // SHOP LOGOUT
    // ============================================================

    case AUTH_LOGOUT_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case AUTH_LOGOUT_SUCCESS:
      return {
        ...state,

        shopUser: null,
        shopAuthenticated: false,
        shopInitializing: false,

        loading: false,
        error: null,
      };

    case AUTH_LOGOUT_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    // ============================================================
    // ADMIN LOGIN
    // ============================================================

    case AUTH_ADMIN_LOGIN_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case AUTH_ADMIN_LOGIN_SUCCESS:
      return {
        ...state,
        loading: false,

        adminUser: action.payload.user,
        adminAuthenticated: true,
        adminInitializing: false,

        error: null,
      };

    case AUTH_ADMIN_LOGIN_FAILURE:
      return {
        ...state,
        loading: false,

        adminUser: null,
        adminAuthenticated: false,
        adminInitializing: false,

        error: action.payload,
      };

    // ============================================================
    // ADMIN PROFILE
    // ============================================================

    case AUTH_ADMIN_PROFILE_REQUEST:
      return {
        ...state,
        adminInitializing: true,
        error: null,
      };

    case AUTH_ADMIN_PROFILE_SUCCESS:
      return {
        ...state,

        adminUser: action.payload,
        adminAuthenticated: true,
        adminInitializing: false,

        error: null,
      };

    case AUTH_ADMIN_PROFILE_FAILURE:
      return {
        ...state,

        adminUser: null,
        adminAuthenticated: false,
        adminInitializing: false,
      };

    // ============================================================
    // ADMIN LOGOUT
    // ============================================================

    case AUTH_ADMIN_LOGOUT_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case AUTH_ADMIN_LOGOUT_SUCCESS:
      return {
        ...state,

        adminUser: null,
        adminAuthenticated: false,
        adminInitializing: false,

        loading: false,
        error: null,
      };

    case AUTH_ADMIN_LOGOUT_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    default:
      return state;
  }
};

export default authReducer;
