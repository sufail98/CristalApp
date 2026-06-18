import axios from 'axios'
import { BASE_URL } from './baseUrl'
import { store } from '../redux/store.js'

// Create axios instance
const axiosInstance = axios.create({
  baseURL: BASE_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

/* =========================
   REQUEST INTERCEPTOR
========================= */
axiosInstance.interceptors.request.use(
  (config) => {
    // Get token from localStorage
    const token = localStorage.getItem('authToken')
    
    // Get dbName from localStorage
    
    
    // Get baseUrl from Redux store
    const state = store.getState()
    const dbName = state?.school?.dbName || localStorage.getItem('dbName')

    const baseUrl = state?.school?.baseUrl

    // Set Authorization header
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Set X-Database-Name header
    if (dbName) {
      config.headers['X-Database-Name'] = dbName
    }

    // Update baseURL if available in store
    if (baseUrl) {
      config.baseURL = baseUrl
    }

    return config
  },
  (error) => Promise.reject(error)
)

/* =========================
   RESPONSE INTERCEPTOR
========================= */
axiosInstance.interceptors.response.use(
  (response) => response.data, // return only data
  (error) => {
    if (error.response) {
      const { status } = error.response

      // Unauthorized / token expired
      if (status === 401) {
        localStorage.removeItem('authToken')
        localStorage.removeItem('dbName')
        // optional: redirect to login
        // window.location.href = '/login'
      }
    }

    return Promise.reject(error.response?.data || error.message)
  }
)

export default axiosInstance