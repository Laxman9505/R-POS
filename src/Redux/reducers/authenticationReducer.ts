import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { readApiError } from "../../helpers/apiError";
import { removeLocalStorage, setLocalStorage } from "../../helpers/frontendHelper";
import { deviceName, forgetRememberedDevice, readRememberedDevice, saveRememberedDevice } from "../../helpers/rememberedDevice";
import {
  completeRegistration,
  getAccount,
  login,
  resetPassword,
  verifyLogin,
  startPasswordReset,
  startRegistration,
  switchBusiness,
  verifyPasswordReset,
  verifyRegistration,
  type Account,
  type RegisterRequest,
} from "../../services/accountApi";

export const ACCOUNT_STORAGE_KEY = "userDetails";

export function readAccount(): Account | null {
  const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as Account;
  } catch {
    return null;
  }
}

function saveSession(token: string, account: Account) {
  setLocalStorage("token", token);
  setLocalStorage("userDetails", JSON.stringify(account));
}

export const loginRequest = createAsyncThunk("authentication/login", async (request: { email: string; password: string }, { rejectWithValue }) => {
  try {
    const remembered = readRememberedDevice(request.email);
    const result = await login(request.email, request.password, remembered?.token ?? null);
    if (remembered && !result.login) {
      forgetRememberedDevice(request.email);
    }
    return result;
  } catch (error) {
    return rejectWithValue(readApiError(error));
  }
});

export const verifyLoginRequest = createAsyncThunk(
  "authentication/verifyLogin",
  async (request: { email: string; code: string; rememberDevice: boolean }, { rejectWithValue }) => {
    try {
      const result = await verifyLogin(request.email, request.code, request.rememberDevice, deviceName());
      if (result.deviceId && result.deviceToken) {
        saveRememberedDevice(request.email, { id: result.deviceId, token: result.deviceToken });
      }
      return result;
    } catch (error) {
      return rejectWithValue(readApiError(error));
    }
  },
);

export const startRegistrationRequest = createAsyncThunk("authentication/startRegistration", async (email: string, { rejectWithValue }) => {
  try {
    return await startRegistration(email);
  } catch (error) {
    return rejectWithValue(readApiError(error));
  }
});

export const verifyRegistrationRequest = createAsyncThunk(
  "authentication/verifyRegistration",
  async (request: { email: string; code: string }, { rejectWithValue }) => {
    try {
      return await verifyRegistration(request.email, request.code);
    } catch (error) {
      return rejectWithValue(readApiError(error));
    }
  },
);

export const completeRegistrationRequest = createAsyncThunk(
  "authentication/completeRegistration",
  async (request: RegisterRequest, { rejectWithValue }) => {
    try {
      return await completeRegistration(request);
    } catch (error) {
      return rejectWithValue(readApiError(error));
    }
  },
);

export const startPasswordResetRequest = createAsyncThunk("authentication/startPasswordReset", async (email: string, { rejectWithValue }) => {
  try {
    return await startPasswordReset(email);
  } catch (error) {
    return rejectWithValue(readApiError(error));
  }
});

export const verifyPasswordResetRequest = createAsyncThunk(
  "authentication/verifyPasswordReset",
  async (request: { email: string; code: string }, { rejectWithValue }) => {
    try {
      return await verifyPasswordReset(request.email, request.code);
    } catch (error) {
      return rejectWithValue(readApiError(error));
    }
  },
);

export const resetPasswordRequest = createAsyncThunk(
  "authentication/resetPassword",
  async (request: { resetToken: string; password: string }, { rejectWithValue }) => {
    try {
      return await resetPassword(request.resetToken, request.password);
    } catch (error) {
      return rejectWithValue(readApiError(error));
    }
  },
);

export const switchBusinessRequest = createAsyncThunk("authentication/switchBusiness", async (businessId: string | null, { rejectWithValue }) => {
  try {
    return await switchBusiness(businessId);
  } catch (error) {
    return rejectWithValue(readApiError(error));
  }
});

export const loadAccountRequest = createAsyncThunk("authentication/loadAccount", async (_, { rejectWithValue }) => {
  try {
    return await getAccount();
  } catch (error) {
    return rejectWithValue(readApiError(error));
  }
});

const authenticationSlice = createSlice({
  name: "authentication",
  initialState: {
    isLoggedIn: Boolean(localStorage.getItem("token")),
    account: readAccount() as Account | null,
    loading: false,
    accountLoading: false,
    error: "" as string,
  },
  reducers: {
    logout(state) {
      state.isLoggedIn = false;
      state.account = null;
      state.error = "";
      removeLocalStorage("token");
      removeLocalStorage("userDetails");
    },
    clearAuthError(state) {
      state.error = "";
    },
    accountSynced(state, action: { payload: Account | null }) {
      if (!action.payload) {
        return;
      }
      state.account = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(loginRequest.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.login) {
          state.isLoggedIn = true;
          state.account = action.payload.login.account;
          saveSession(action.payload.login.accessToken, action.payload.login.account);
        }
      })
      .addCase(loginRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(verifyLoginRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(verifyLoginRequest.fulfilled, (state, action) => {
        state.loading = false;
        state.isLoggedIn = true;
        state.account = action.payload.account;
        saveSession(action.payload.accessToken, action.payload.account);
      })
      .addCase(verifyLoginRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(startRegistrationRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(startRegistrationRequest.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(startRegistrationRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(verifyRegistrationRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(verifyRegistrationRequest.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(verifyRegistrationRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(completeRegistrationRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(completeRegistrationRequest.fulfilled, (state, action) => {
        state.loading = false;
        state.isLoggedIn = true;
        state.account = action.payload.account;
        saveSession(action.payload.accessToken, action.payload.account);
      })
      .addCase(completeRegistrationRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(startPasswordResetRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(startPasswordResetRequest.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(startPasswordResetRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(verifyPasswordResetRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(verifyPasswordResetRequest.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(verifyPasswordResetRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(resetPasswordRequest.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(resetPasswordRequest.fulfilled, (state, action) => {
        state.loading = false;
        state.isLoggedIn = true;
        state.account = action.payload.account;
        saveSession(action.payload.accessToken, action.payload.account);
      })
      .addCase(resetPasswordRequest.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      })
      .addCase(switchBusinessRequest.fulfilled, (state, action) => {
        state.isLoggedIn = true;
        state.account = action.payload.account;
        saveSession(action.payload.accessToken, action.payload.account);
      })
      .addCase(loadAccountRequest.pending, (state) => {
        state.accountLoading = true;
      })
      .addCase(loadAccountRequest.fulfilled, (state, action) => {
        state.accountLoading = false;
        state.account = action.payload;
        state.isLoggedIn = true;
        setLocalStorage("userDetails", JSON.stringify(action.payload));
      })
      .addCase(loadAccountRequest.rejected, (state) => {
        state.accountLoading = false;
      });
  },
});

export const { logout, clearAuthError, accountSynced } = authenticationSlice.actions;
export default authenticationSlice.reducer;
