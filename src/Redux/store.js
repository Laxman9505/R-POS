import { configureStore } from "@reduxjs/toolkit";
import authenticationReducer from "./reducers/authenticationReducer.ts";
import commonReducer from "./reducers/commonReducer";
import formDataReducer from "./reducers/formDataReducer.ts";

export const store = configureStore({
  reducer: {
    commonReducer,
    authenticationReducer,
    formDataReducer,
  },
});
