import { combineReducers } from "redux";

import dashboardReducer from "../../features/admin/dashboard/dashboard.reducer";
import authReducer from "../../features/auth/auth.reducer";

const rootReducer = combineReducers({
  auth: authReducer,
  dashboard: dashboardReducer,
});

export default rootReducer;
