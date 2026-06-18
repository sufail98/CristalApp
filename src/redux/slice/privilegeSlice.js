// store/slices/privilegeSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axiosInstance from '../../utils/axiosConfig'

// ── Async thunk to fetch privileges once ────────────────────────────────────
export const fetchPrivileges = createAsyncThunk(
  'privilege/fetchPrivileges',
  async (userGroupId, { rejectWithValue }) => {
    try {
      const res = await axiosInstance.get(`get-privileges-byId/${userGroupId}`)
      console.log(res.data);
      
      
      return res.data
    } catch (err) {
      return rejectWithValue(err?.response?.data || 'Failed to fetch privileges')
    }
  }
)

const privilegeSlice = createSlice({
  name: 'privilege',
  initialState: {
    privileges: {},    // { [windowName]: { can_all, can_add, can_edit, ... } }
    loading: false,
    fetched: false,
    
    error: null,
  },
  reducers: {
    // Call on logout to reset
    clearPrivileges: (state) => {
      state.privileges = {}
      state.fetched = false
      state.loading = false
      state.error = null
    },
    // Force re-fetch next time hook is used
    invalidatePrivileges: (state) => {
      state.fetched = false
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPrivileges.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchPrivileges.fulfilled, (state, action) => {
        state.loading = false
        state.fetched = true

        const data = action.payload
        if (Array.isArray(data)) {
          const map = {}
          data.forEach((item) => {
            map[item.window_name] = {
              can_all: !!item.can_all,
              can_add: !!item.can_add,
              can_edit: !!item.can_edit,
              can_delete: !!item.can_delete,
              can_post: !!item.can_post,
              can_view: !!item.can_view,
              can_home: !!item.can_home,
            }
          })
          state.privileges = map
        }
      })
      .addCase(fetchPrivileges.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { clearPrivileges, invalidatePrivileges } = privilegeSlice.actions
export default privilegeSlice.reducer