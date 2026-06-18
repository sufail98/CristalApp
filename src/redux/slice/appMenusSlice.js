import { createSlice } from '@reduxjs/toolkit'

// In your appMenusSlice.js
const appMenusSlice = createSlice({
  name: 'appMenus',
  initialState: {
    menus: [],
    pageTitle: '',
    appKey: '',        // ← replaces appIcon
  },
  reducers: {
    setAppMenus: (state, action) => {
      state.menus      = action.payload.menus;
      state.pageTitle  = action.payload.pageTitle;
      state.appKey     = action.payload.appKey;   // ← store nameKey string
    },
  },
});

export const { setAppMenus } = appMenusSlice.actions
export default appMenusSlice.reducer