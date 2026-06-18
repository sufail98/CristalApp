import React, { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import axiosInstance from '../../utils/axiosConfig'
import { useDispatch } from 'react-redux'
import { loginSuccess } from '../../redux/slice/auth/authSlice'
import { Eye, EyeOff } from 'lucide-react'
import axios from 'axios'
import { setSchoolDetails } from '../../redux/slice/schoolSlice'

const url = 'https://online.cristaledu.com';

const Login = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const dispatch = useDispatch()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [schoolCode, setSchoolCode] = useState('')
  const [rememberMe, setRememberMe] = useState(false)

  // Ref to access latest state inside auto-submit
  const formRef = useRef(null)

  // ─── Helpers ────────────────────────────────────────────────────────────────

  /** Extract hostname from a URL string, e.g. "https://test.cristaledu.com/..." → "test.cristaledu.com" */
  const extractDomain = (urlString) => {
    try {
      return new URL(urlString).hostname
    } catch {
      return null
    }
  }

  /** Current page hostname */
  const getCurrentDomain = () => window.location.hostname

  /** Set a cookie with optional expiry in days */
  const setCookie = (name, value, days = 30) => {
    const date = new Date()
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
    document.cookie = `${name}=${encodeURIComponent(value)};expires=${date.toUTCString()};path=/`
  }

  /** Read a cookie by name */
  const getCookie = (name) => {
    const nameEQ = `${name}=`
    for (let cookie of document.cookie.split(';')) {
      cookie = cookie.trim()
      if (cookie.startsWith(nameEQ)) {
        return decodeURIComponent(cookie.substring(nameEQ.length))
      }
    }
    return null
  }

  /** Delete a cookie */
  const deleteCookie = (name) => {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`
  }

  // ─── On Mount: check query params first, then cookies ───────────────────────

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const qSchoolCode  = params.get('schoolCode')
    const qUsername    = params.get('username')
    const qPassword    = params.get('password')
    const qRememberMe  = params.get('rememberMe') === 'true'

    if (qSchoolCode && qUsername && qPassword) {
      // ── Redirected from online → offline domain: auto-fill & submit ──
      setSchoolCode(qSchoolCode)
      setUsername(qUsername)
      setPassword(qPassword)
      setRememberMe(qRememberMe)

      // Remove credentials from address bar immediately
      window.history.replaceState({}, '', window.location.pathname)

      // Auto-submit after state is set (next tick)
      setTimeout(() => {
        formRef.current?.requestSubmit()
      }, 0)

    } else {
      // ── Normal visit: restore "Remember Me" credentials from cookies ──
      const savedSchoolCode = getCookie('savedSchoolCode')
      const savedUsername   = getCookie('savedUsername')
      const savedPassword   = getCookie('savedPassword')
      const savedRememberMe = getCookie('savedRememberMe') === 'true'

      if (savedRememberMe && savedSchoolCode && savedUsername && savedPassword) {
        setSchoolCode(savedSchoolCode)
        setUsername(savedUsername)
        setPassword(savedPassword)
        setRememberMe(true)
      }
    }
  }, [])

  // ─── Fetch Class Charges ─────────────────────────────────────────────────────

  const fetchClassCharges = async (employeeId) => {
    try {
      const res = await axios.post(`${url}/Api/public/api/get-class-charges`, { employeeId })
      console.log('CLASS CHARGES API RESPONSE:', res.data)
      localStorage.setItem('classCharges', JSON.stringify(res.data))
      return res.data || []
    } catch (err) {
      console.warn('[ClassCharges] Fetch failed:', err?.response?.data || err.message)
      return []
    }
  }

  // ─── Submit Handler ──────────────────────────────────────────────────────────

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // ── Step 1: Get school details ──────────────────────────────────────────
      const schoolRes = await axios.post(`${url}/Api/public/api/get-school`, { slno: schoolCode })

      if (!schoolRes.data.school_details || schoolRes.data.school_details.length === 0) {
        throw new Error('School not found')
      }

      const schoolData      = schoolRes.data.school_details[0]
      const schoolBaseUrl   = schoolData.baseUrl
      const applicationType = schoolData.ApplicationType  // "Online" | "Offline"

      // ── Step 2: Offline redirect logic ─────────────────────────────────────
      if (applicationType === 'Offline') {
        const offlineDomain  = extractDomain(schoolBaseUrl)  // e.g. "test.cristaledu.com"
        const currentDomain  = getCurrentDomain()             // e.g. "online.cristaledu.com"

        if (offlineDomain && offlineDomain !== currentDomain) {
          // Build redirect URL with credentials as query params
          const params = new URLSearchParams({
            schoolCode,
            username,
            password,
            rememberMe: rememberMe.toString(),
          })

          // Redirect to the school's offline domain — execution stops here
          window.location.replace(`https://${offlineDomain}/?${params.toString()}`)
          return
        }

        // If already on the correct offline domain, fall through to normal login
      }

      // ── Step 3: Store school data & dispatch ────────────────────────────────
      localStorage.setItem('dbName', schoolData.dbName)

      dispatch(
        setSchoolDetails({
          schoolid:       schoolData['schoolid '],
          schoolName:     schoolData.schoolName,
          serialNo:       schoolData.serialNo,
          baseUrl:        schoolData.baseUrl,
          dbName:         schoolData.dbName,
          dbNameDecrypt:  schoolData.dbNameDecrypt,
        })
      )

      // ── Step 4: Login ───────────────────────────────────────────────────────
      const res   = await axiosInstance.post('login', { username, password })
      const token = res.data.token
      localStorage.setItem('authToken', token)

      // ── Step 5: Check auth ──────────────────────────────────────────────────
      const checkAuth = await axiosInstance.get('check-auth')
      const userData  = checkAuth.data.user

      // ── Step 6: Resolve accYear ─────────────────────────────────────────────
      const rawAccYear = localStorage.getItem('persist:accYear')
      let accYear = '2026-2027'
      if (rawAccYear) {
        try {
          const parsed = JSON.parse(rawAccYear)
          const years  = JSON.parse(parsed.accYears || '[]')
          const active = years.find((y) => y.status === true) ?? years[0]
          if (active?.AccYear) accYear = active.AccYear
        } catch (_) {}
      }

      // ── Step 7: Fetch class charges (employees only) ────────────────────────
      const employeeId = userData?.employeeId ?? null
      let classCharges = []
      if (employeeId !== null && employeeId !== undefined) {
        classCharges = await fetchClassCharges(employeeId)
        console.log('Fetched Class Charges:', classCharges)
      }

      // ── Step 8: Dispatch login success ──────────────────────────────────────
      dispatch(
        loginSuccess({
          token:       res.data.token,
          isLoggedIn:  checkAuth.data.isLoggedIn,
          userData,
          classCharges,
        })
      )

      // ── Step 9: Handle Remember Me ──────────────────────────────────────────
      if (rememberMe) {
        setCookie('savedSchoolCode', schoolCode, 30)
        setCookie('savedUsername',   username,   30)
        setCookie('savedPassword',   password,   30)
        setCookie('savedRememberMe', 'true',     30)
      } else {
        deleteCookie('savedSchoolCode')
        deleteCookie('savedUsername')
        deleteCookie('savedPassword')
        deleteCookie('savedRememberMe')
      }

      localStorage.setItem('authToken', token)
      navigate('/')

    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        t('loginPage.invalidCredentials', 'Invalid credentials')
      )
    } finally {
      setLoading(false)
    }
  }

  // ─── UI ─────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 overflow-auto">
      <div className="bg-white shadow-lg w-full max-w-md mx-4">
        <div className="p-5">
          <img
            src="/images/cristal horizonal logo pntg-01.png"
            className="w-[300px] block mx-auto mb-5"
            alt="Logo"
          />

          <div className="text-center mb-5">
            <h2 className="text-2xl font-semibold text-gray-900">
              {t('loginPage.heading')}
            </h2>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded">
              {error}
            </div>
          )}

          <form ref={formRef} onSubmit={handleSubmit}>
            {/* School Code */}
            <div className="mb-6">
              <label className="block text-gray-700 text-sm font-medium mb-2">
                {t('loginPage.schoolCodePlaceholder', 'School Code')}
              </label>
              <input
                type="text"
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 focus:outline-none focus:border-gray-900 transition"
                placeholder={t('loginPage.schoolCodePlaceholder', 'Enter school code')}
                required
              />
            </div>

            {/* Username */}
            <div className="mb-6">
              <label className="block text-gray-700 text-sm font-medium mb-2">
                {t('loginPage.usernamePlaceholder')}
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 focus:outline-none focus:border-gray-900 transition"
                placeholder={t('loginPage.usernamePlaceholder')}
                required
              />
            </div>

            {/* Password */}
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-medium mb-2">
                {t('loginPage.passwordPlaceholder')}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 pr-12 border border-gray-300 focus:outline-none focus:border-gray-900 transition"
                  placeholder={t('loginPage.passwordPlaceholder')}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="mb-8 flex items-center">
              <input
                type="checkbox"
                id="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary cursor-pointer"
              />
              <label htmlFor="rememberMe" className="ml-2 text-sm text-gray-700 cursor-pointer">
                {t('loginPage.rememberMe', 'Remember me')}
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white py-3 font-medium hover:bg-primary/90 transition disabled:opacity-50"
            >
              {loading ? t('common.loading', 'Loading...') : t('loginPage.loginButton')}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Login