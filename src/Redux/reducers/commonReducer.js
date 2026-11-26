import { createSlice } from "@reduxjs/toolkit";

const commonSlice = createSlice({
  name: "common",
  initialState: {
    releaseVersion: "0.0.0",
  },
  reducers: {},
});

export default commonSlice.reducer;
