import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  schoolId: null,
  schoolName: '',
  serialNo: '',
  baseUrl: '',
  dbName: '',
  dbNameDecrypt: '',
}

const schoolSlice = createSlice({
  name: 'school',
  initialState,
  reducers: {
    setSchoolDetails: (state, action) => {
      const { schoolid, schoolName, serialNo, baseUrl, dbName, dbNameDecrypt } = action.payload
      state.schoolId = schoolid
      state.schoolName = schoolName
      state.serialNo = serialNo
      state.baseUrl = baseUrl
      state.dbName = dbName
      state.dbNameDecrypt = dbNameDecrypt
      
    },
    clearSchoolDetails: (state) => {
      state.schoolId = null
      state.schoolName = ''
      state.serialNo = ''
      state.baseUrl = ''
      state.dbName = ''
      state.dbNameDecrypt = ''
      
      // Remove from localStorage
      localStorage.removeItem('dbName')
    },
  },
})

export const { setSchoolDetails, clearSchoolDetails } = schoolSlice.actions
export default schoolSlice.reducer