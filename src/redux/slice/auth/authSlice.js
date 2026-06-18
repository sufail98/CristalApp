import { createSlice } from '@reduxjs/toolkit'

const tokenFromStorage = localStorage.getItem('authToken')

const initialState = {
  token: tokenFromStorage || null,
  isLoggedIn: !!tokenFromStorage,
  userData: null,
  classCharges: [], // ✅ New field for class charges
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginSuccess: (state, action) => {
      state.token = action.payload.token
      state.isLoggedIn = true
      state.userData = action.payload.userData
      state.classCharges = action.payload.classCharges || [] // ✅ Store class charges
      localStorage.setItem('authToken', action.payload.token)
    },
    logout: (state) => {
      state.token = null
      state.isLoggedIn = false
      state.userData = null
      state.classCharges = [] // ✅ Clear class charges on logout
      localStorage.removeItem('authToken')
    },
    // ✅ Optional: Add reducer to update class charges separately
    setClassCharges: (state, action) => {
      state.classCharges = action.payload
    }
  },
})

export const { loginSuccess, logout, setClassCharges } = authSlice.actions
export default authSlice.reducer