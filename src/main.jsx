import { ConfigProvider } from "antd";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import App from "./App";
import { ToastProvider } from "./components/ui";
import { INPUT_BORDER_COLOR, INPUT_LABEL_COLOR, PRIMARY_COLOR } from "./constants/constants";
import { initApiInterceptors } from "./helpers/baseURL";
import { store } from "./Redux/store";
import { applyTheme } from "./styles/applyTheme";
import "./styles/foundation.css";
import "./styles/workspace.css";
import "./styles/index.css";

applyTheme();

initApiInterceptors(store.dispatch);

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <Provider store={store}>
    <ToastProvider>
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: PRIMARY_COLOR,
          colorBorder: INPUT_BORDER_COLOR,
          colorText: INPUT_LABEL_COLOR,
        },
      }}
    >
      <App />
    </ConfigProvider>
    </ToastProvider>
  </Provider>
);
