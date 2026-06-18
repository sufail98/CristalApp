import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosConfig";

// 🔹 Initial State
const initialState = {
  standards: [],         // processed Standard array
  tutorshipClasses: [],  // processed tutorshipclass array ✅
  rawData: null,
  loading: false,
  error: null,
};

// 🔹 API CALL
export const fetchStdDiv = createAsyncThunk(
  "stdDiv/fetchStdDiv",
  async ({ accyear, employeeId, userId }, { rejectWithValue }) => {
    console.log('userId', userId);
    try {
      const response = await axiosInstance.post(
        "std-div-from-accyear",
        {
          accyear,
          employeeId,
          userId:null,
        }
      );
      console.log(response.data);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data || "Failed to fetch standard/division"
      );
    }
  }
);

// 🔹 Slice
const stdDivSlice = createSlice({
  name: "stdDiv",
  initialState,
  reducers: {
    resetStdDiv: (state) => {
      state.standards = [];
      state.tutorshipClasses = []; // ✅ reset added
      state.rawData = null;
      state.loading = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder

      .addCase(fetchStdDiv.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchStdDiv.fulfilled, (state, action) => {
        state.loading = false;
        state.rawData = action.payload;

        state.standards        = action.payload?.Standard        || []; // existing
        state.tutorshipClasses = action.payload?.tutorshipclass  || []; // ✅ new
      })

      .addCase(fetchStdDiv.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { resetStdDiv } = stdDivSlice.actions;
export default stdDivSlice.reducer;