// store.js
import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slice/auth/authSlice'
import appMenusReducer from './slice/appMenusSlice'
import accYearReducer from './slice/accYearSlice'
import branchReducer from './slice/branchSlice'
import schoolReducer from './slice/schoolSlice'
import privilegeReducer from './slice/privilegeSlice'
import stdDivReducer from './slice/stdDivSlice'

import { persistStore, persistReducer } from 'redux-persist'
import storage from 'redux-persist/lib/storage'

const authPersistConfig = {
  key: 'auth',
  storage,
  whitelist: ['token', 'isLoggedIn', 'userData'],
}

const appMenusPersistConfig = {
  key: 'appMenus',
  storage,
  whitelist: ['menus', 'pageTitle', 'appKey'],
}

const accYearPersistConfig = {
  key: 'accYear',
  storage,
  whitelist: ['accYears', 'selectedAccYear'],
}

const schoolPersistConfig = {
  key: 'school',
  storage,
  whitelist: ['schoolId', 'schoolName', 'serialNo', 'baseUrl', 'dbName', 'dbNameDecrypt'],
}

const persistedAuthReducer = persistReducer(authPersistConfig, authReducer)
const persistedAppMenusReducer = persistReducer(appMenusPersistConfig, appMenusReducer)
const persistedAccYearReducer = persistReducer(accYearPersistConfig, accYearReducer)
const persistedSchoolReducer = persistReducer(schoolPersistConfig, schoolReducer)

export const store = configureStore({
  reducer: {
    auth: persistedAuthReducer,
    appMenus: persistedAppMenusReducer,
    accYear: persistedAccYearReducer,
    branch: branchReducer,
    school: persistedSchoolReducer,
    privilege: privilegeReducer,
     stdDiv: stdDivReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
})

export const persistor = persistStore(store)