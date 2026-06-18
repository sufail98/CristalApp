// branchSlice.js
import { createSlice } from '@reduxjs/toolkit'

const branchSlice = createSlice({
  name: 'branch',
  initialState: {
    branchData: null,
    loading: false,
    error: null,
  },
  reducers: {
    setBranchLoading: (state) => {
      state.loading = true
      state.error = null
    },
    setBranchData: (state, action) => {
      state.loading = false
      state.branchData = action.payload
      state.error = null
    },
    setBranchError: (state, action) => {
      state.loading = false
      state.error = action.payload
    },
    clearBranchData: (state) => {
      state.branchData = null
      state.loading = false
      state.error = null
    },
  },
})

export const {
  setBranchLoading,
  setBranchData,
  setBranchError,
  clearBranchData,
} = branchSlice.actions

export default branchSlice.reducer