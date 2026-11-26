import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { readApiError } from "../../helpers/apiError";
import { getRegistrationFormData } from "../../services/formDataApi";

export const loadRegistrationFormData = createAsyncThunk("formData/registration", async (_, { rejectWithValue }) => {
  try {
    return await getRegistrationFormData();
  } catch (error) {
    return rejectWithValue(readApiError(error));
  }
});

const formDataSlice = createSlice({
  name: "formData",
  initialState: {
    loading: false,
    error: "",
    industries: [] as { id: string; name: string }[],
    countries: [] as {
      id: string;
      name: string;
      code: string;
      currencyCode: string;
      businessNumberLabel: string;
      businessNumberDigits: number | null;
    }[],
    locationCounts: [] as { id: string; name: string }[],
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadRegistrationFormData.pending, (state) => {
        state.loading = true;
        state.error = "";
      })
      .addCase(loadRegistrationFormData.fulfilled, (state, action) => {
        state.loading = false;
        state.industries = action.payload.industries;
        state.countries = action.payload.countries;
        state.locationCounts = action.payload.locationCounts;
      })
      .addCase(loadRegistrationFormData.rejected, (state, action) => {
        state.loading = false;
        state.error = String(action.payload || "Something went wrong.");
      });
  },
});

export default formDataSlice.reducer;
