import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { FaEye, FaEyeSlash } from 'react-icons/fa'

const INITIAL_FORM = {
  username:    '',
  password:    '',
  name:        '',
  employeeId:  '',
  usergroupId: '',
  Status:      true,
}

const UserFormModal = ({
  isOpen,
  mode = 'add',
  editData = null,
  branchId = 1,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const [formData, setFormData]   = useState(INITIAL_FORM)
  const [errors, setErrors]       = useState({})
  const [isSaving, setIsSaving]   = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loadingUser, setLoadingUser] = useState(false)

  // Dropdown data
  const [employees,   setEmployees]   = useState([])
  const [userGroups,  setUserGroups]  = useState([])
  const [loadingEmps, setLoadingEmps] = useState(false)
  const [loadingGrps, setLoadingGrps] = useState(false)

  const isReadOnly = mode === 'view'

  /* ========== Fetch dropdown data ========== */

  const fetchEmployees = useCallback(async () => {
    if (!branchId) return
    try {
      setLoadingEmps(true)
      const res = await axiosInstance.post('/employees', {
                        branchId: branchId,
                        userId: null,
                      })
      const data = res.data?.data || res.data || []
      setEmployees(
        data.map((emp) => ({
          label: emp.employeeName,
          value: emp.employeeId,
        }))
      )
    } catch (err) {
      console.error('Fetch employees failed:', err)
      showToast.error('Failed to load employees')
    } finally {
      setLoadingEmps(false)
    }
  }, [branchId])

  const fetchUserGroups = useCallback(async () => {
    try {
      setLoadingGrps(true)
      const res = await axiosInstance.post('/user-groups', {
                  branchId: branchId,
                  userId: null,
                })
      const data = res.data?.data || res.data || []
      setUserGroups(
        data.map((g) => ({
          label: g.usergroupName,
          value: g.usergroupId || g.id,
        }))
      )
    } catch (err) {
      console.error('Fetch user groups failed:', err)
      showToast.error('Failed to load user groups')
    } finally {
      setLoadingGrps(false)
    }
  }, [])

  /* ========== Fetch user by id when editing ========== */

  const fetchUserById = useCallback(async (id) => {
    try {
      setLoadingUser(true)
      const res  = await axiosInstance.get(`/user-byid/${id}`)
      const data = res.data
      setFormData({
        username:    data.username    || '',
        password:    data.password    || '',          // never pre-fill password
        name:        data.name        || '',
        employeeId:  data.employeeId  || '',
        usergroupId: data.usergroupId || '',
        Status:      data.Status ?? true,
      })
      setErrors({})
    } catch (err) {
      console.error('Fetch user failed:', err)
      showToast.error('Failed to load user data')
      onClose()
    } finally {
      setLoadingUser(false)
    }
  }, [onClose])

  /* ========== Sync form when modal opens ========== */

  useEffect(() => {
    if (!isOpen) return

    fetchEmployees()
    fetchUserGroups()

    if (mode === 'edit' && editData) {
      const id = editData.id || editData.userId || editData.UserId
      fetchUserById(id)
    } else {
      setFormData(INITIAL_FORM)
      setErrors({})
    }
  }, [isOpen, mode, editData])

  /* ========== Handlers ========== */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev)  => ({ ...prev, [key]: '' }))
  }, [])

  /* ========== Validation ========== */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.username.trim())
      newErrors.username = t('common.validation.required', { field: t('userPage.form.username') })

    if (!formData.password.trim() && mode === 'add')
      newErrors.password = t('common.validation.required', { field: t('userPage.form.password') })

    if (!formData.name.trim())
      newErrors.name = t('common.validation.required', { field: t('userPage.form.name') })

    if (!formData.employeeId)
      newErrors.employeeId = t('common.validation.required', { field: t('userPage.form.employee') })

    if (!formData.usergroupId)
      newErrors.usergroupId = t('common.validation.required', { field: t('userPage.form.userGroup') })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, mode, t])

  /* ========== API calls ========== */

  // Payload shape matches backend:
  // {"username","password","name","CreatedUser","employeeId","Status","branchId","usergroupId"}

  const createUser = async () => {
    return axiosInstance.post('/save-user', {
      username:    formData.username.trim(),
      password:    formData.password,
      name:        formData.name.trim(),
      employeeId:  formData.employeeId,
      usergroupId: formData.usergroupId,
      Status:      formData.Status,
      branchId,
      CreatedUser: String(userId),
    })
  }

  const updateUser = async () => {
    const id = editData?.id || editData?.userId || editData?.UserId
    const payload = {
      username:    formData.username.trim(),
      name:        formData.name.trim(),
      employeeId:  formData.employeeId,
      usergroupId: formData.usergroupId,
      Status:      formData.Status,
      branchId,
      UpdatedUser: String(userId),
    }
    // Only include password if user typed a new one
    if (formData.password.trim()) {
      payload.password = formData.password
    }
    return axiosInstance.post(`/update-user/${id}`, payload)
  }

  /* ========== Save ========== */

 const handleSave = async () => {
  if (isSaving) return
  if (!validate()) return

  try {
    setIsSaving(true)
    if (mode === 'add') {
      await createUser()
      showToast.success(t('userPage.toast.added'))
    }
    if (mode === 'edit') {
      await updateUser()
      showToast.success(t('userPage.toast.updated'))
    }

    setFormData(INITIAL_FORM)   // 👈 clears password before browser can sniff it
    onSuccess?.()
    onClose()
  } catch (err) {
    console.error('Save user failed:', err)
    showToast.error(err?.response?.data?.message || t('userPage.toast.error'))
  } finally {
    setIsSaving(false)
  }
}

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`userPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving || loadingUser}
      onClose={onClose}
      onSave={handleSave}
    >
      {loadingUser ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <svg className="w-8 h-8 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm text-gray-500">Loading user data...</span>
          </div>
        </div>
      ) : (
       <div className="grid grid-cols-1 md:grid-cols-2 gap-4" autoComplete="off">
          {/* Username */}
          <TextInput
            label={t('userPage.form.username')}
            value={formData.username}
            readOnly={isReadOnly}
            required
            error={errors.username}
            onChange={(e) => handleChange('username', e.target.value)}
          />

          {/* Password */}
       <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">
              {t('userPage.form.password')}
              {mode === 'add' && <span className="text-red-500"> *</span>}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                readOnly={isReadOnly}
                autoComplete="new-password"
                placeholder={mode === 'edit' ? 'Leave blank to keep current' : ''}
                onChange={(e) => handleChange('password', e.target.value)}
                className={`w-full border rounded-md px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400
                  ${errors.password ? 'border-red-400' : 'border-gray-300'}
                  ${isReadOnly ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}`}
              />
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                >
                  {showPassword ? <FaEyeSlash size={15} /> : <FaEye size={15} />}
                </button>
              )}
            </div>
            {errors.password && (
              <p className="text-xs text-red-500">{errors.password}</p>
            )}
          </div>

          {/* Full Name */}
          <TextInput
            label={t('userPage.form.name')}
            value={formData.name}
            readOnly={isReadOnly}
            required
            error={errors.name}
            onChange={(e) => handleChange('name', e.target.value)}
          />

          {/* Employee — native select, swap for your Dropdown component if preferred */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">
              {t('userPage.form.employee')} <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.employeeId}
              disabled={isReadOnly || loadingEmps}
              onChange={(e) => handleChange('employeeId', e.target.value)}
              className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400
                ${errors.employeeId ? 'border-red-400' : 'border-gray-300'}
                ${isReadOnly ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}`}
            >
              <option value="">
                {loadingEmps ? 'Loading employees...' : 'Select employee'}
              </option>
              {employees.map((emp) => (
                <option key={emp.value} value={emp.value}>
                  {emp.label}
                </option>
              ))}
            </select>
            {errors.employeeId && (
              <p className="text-xs text-red-500">{errors.employeeId}</p>
            )}
          </div>

          {/* User Group — native select, swap for your Dropdown component if preferred */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">
              {t('userPage.form.userGroup')} <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.usergroupId}
              disabled={isReadOnly || loadingGrps}
              onChange={(e) => handleChange('usergroupId', e.target.value)}
              className={`w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400
                ${errors.usergroupId ? 'border-red-400' : 'border-gray-300'}
                ${isReadOnly ? 'bg-gray-50 cursor-not-allowed' : 'bg-white'}`}
            >
              <option value="">
                {loadingGrps ? 'Loading user groups...' : 'Select user group'}
              </option>
              {userGroups.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
            {errors.usergroupId && (
              <p className="text-xs text-red-500">{errors.usergroupId}</p>
            )}
          </div>

          {/* Status toggle */}
          {!isReadOnly && (
            <div className="flex flex-col gap-1 justify-center">
              <label className="text-sm font-medium text-gray-700">
                {t('userPage.form.status')}
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleChange('Status', !formData.Status)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                    formData.Status ? 'bg-green-500' : 'bg-gray-300'
                  }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    formData.Status ? 'translate-x-6' : 'translate-x-1'
                  }`} />
                </button>
                <span className={`text-sm font-medium ${formData.Status ? 'text-green-600' : 'text-gray-400'}`}>
                  {formData.Status
                    ? t('common.status.active')
                    : t('common.status.inactive')}
                </span>
              </div>
            </div>
          )}

        </div>
      )}
    </Modal>
  )
}

export default UserFormModal