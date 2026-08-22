import { all, fork } from "redux-saga/effects";

import dashboardSaga from "../../features/admin/dashboard/dashboard.saga";
import authSaga from "../../features/auth/auth.saga";

export default function* rootSaga() {
  yield all([fork(authSaga), fork(dashboardSaga)]);
}
