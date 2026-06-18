// src/redux/slice/accYearSlice.js

import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "../../utils/axiosConfig";

// ============ ASYNC THUNKS ============

// FETCH
// NEW
export const fetchAccYears = createAsyncThunk(
  "accYear/fetchAccYears",
  async ({ branchId, userId }, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.post(`/accyears`, {
        branchId: Number(branchId),
        userId: Number(userId),
      });
      return res.data?.data || res.data || [];
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to fetch");
    }
  }
);

// SAVE
export const saveAccYear = createAsyncThunk(
  "accYear/saveAccYear",
  async (payload, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.post("/save-accyear", payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to save");
    }
  }
);

// UPDATE
export const updateAccYear = createAsyncThunk(
  "accYear/updateAccYear",
  async ({ id, payload }, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.post(`/update-accyear/${id}`, payload);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to update");
    }
  }
);

// DELETE
export const deleteAccYear = createAsyncThunk(
  "accYear/deleteAccYear",
  async (accYearId, { rejectWithValue }) => {
    try {
      await axiosInstance.get(`/accyear-language/${accYearId}`);
      return accYearId;
    } catch (err) {
      return rejectWithValue(err.response?.data || "Failed to delete");
    }
  }
);

// ============ SLICE ============

const initialState = {
  accYears: [],
  selectedAccYear: null,
  loading: false,
  saving: false,
  error: null,
};

const accYearSlice = createSlice({
  name: "accYear",
  initialState,
  reducers: {
    setSelectedAccYear: (state, action) => {
      state.selectedAccYear = action.payload;
    },
    clearSelectedAccYear: (state) => {
      state.selectedAccYear = null;
    },
    clearError: (state) => {
      state.error = null;
    },
    resetAccYearState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      // FETCH
      .addCase(fetchAccYears.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccYears.fulfilled, (state, action) => {
        state.loading = false;
        state.accYears = action.payload;
      })
      .addCase(fetchAccYears.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // SAVE
      .addCase(saveAccYear.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveAccYear.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(saveAccYear.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      // UPDATE
      .addCase(updateAccYear.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateAccYear.fulfilled, (state) => {
        state.saving = false;
      })
      .addCase(updateAccYear.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      // DELETE
      .addCase(deleteAccYear.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteAccYear.fulfilled, (state, action) => {
        state.loading = false;
        state.accYears = state.accYears.filter(
          (item) => item.AccYearId !== action.payload
        );
      })
      .addCase(deleteAccYear.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {
  setSelectedAccYear,
  clearSelectedAccYear,
  clearError,
  resetAccYearState,
} = accYearSlice.actions;

export default accYearSlice.reducer;