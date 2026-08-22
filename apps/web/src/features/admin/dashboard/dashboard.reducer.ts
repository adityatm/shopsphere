import type { DashboardState } from "./dashboard.types";

import {
  DASHBOARD_FETCH_REQUEST,
  DASHBOARD_FETCH_SUCCESS,
  DASHBOARD_FETCH_FAILURE,
} from "./dashboard.actions";

const initialState: DashboardState = {
  data: null,
  loading: false,
  error: null,
};

const dashboardReducer = (
  state: DashboardState = initialState,
  action: any,
): DashboardState => {
  switch (action.type) {
    case DASHBOARD_FETCH_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case DASHBOARD_FETCH_SUCCESS:
      return {
        ...state,
        loading: false,
        data: action.payload,
        error: null,
      };

    case DASHBOARD_FETCH_FAILURE:
      return {
        ...state,
        loading: false,
        error: action.payload,
      };

    default:
      return state;
  }
};

export default dashboardReducer;
