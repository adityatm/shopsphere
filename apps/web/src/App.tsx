import { Provider } from "react-redux";

import AppRouter from "./app/router";
import store from "./app/store/store";

import "./styles/globals.scss";
import AuthInitializer from "./features/auth/components/AuthInitializer";

function App() {
  return (
    <Provider store={store}>
      {/* SHOP AUTH INITIALIZER */}
      <AuthInitializer />
      <AppRouter />
    </Provider>
  );
}

export default App;
