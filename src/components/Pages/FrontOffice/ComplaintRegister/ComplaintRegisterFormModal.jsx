import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import SearchableSelect from '../../../Common/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { apps } from '../../../../utils/menuData'

const INITIAL_FORM = {
  name:        '',
  phone:       '',
  category:    '',
  complaint:   '',
  priority:    '',
  assigned_to: '',
  status:      '',
  remarks:     '',
}

const PRIORITY_OPTIONS = ['LOW', 'MEDIUM', 'HIGH']
const STATUS_OPTIONS   = ['Open', 'In Progress', 'Closed']

const ComplaintRegisterForm = ({ mode: modeProp }) => {
  const { complaintId } = useParams()
  const navigate        = useNavigate()
  const { t }           = useTranslation()

  const mode       = modeProp || (complaintId ? 'edit' : 'add')
  const isReadOnly = mode === 'view'

 const userId = useSelector((state) => state.auth?.userData?.id ?? state.auth?.user?.userId)
  const branchId = useSelector(
    (state) => state.auth?.userData?.branchId || state.auth?.user?.branchId || 1
  )

  const { canAdd, canEdit, canView, message,
          loading: permLoading, fetched: permFetched } = usePermission('complaints')

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  const [formData, setFormData]   = useState(INITIAL_FORM)
  const [errors, setErrors]       = useState({})
  const [isSaving, setIsSaving]   = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [staffList, setStaffList] = useState([])

  /* ─── Fetch Staff ─── */

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const res = await axiosInstance.post(`/employees`, {
  branchId: Number(branchId),
  userId: Number(userId),
})
        const data = res?.data || []
        setStaffList(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error('Failed to fetch staff:', err)
      }
    }
    fetchStaff()
  }, [branchId])

  /* ─── Fetch existing record for edit / view ─── */

  useEffect(() => {
    if (!complaintId) {
      setFormData(INITIAL_FORM)
      setErrors({})
      return
    }

    const fetchRecord = async () => {
      try {
        setIsLoading(true)
        const res  = await axiosInstance.get(`/complaintregister-byid/${complaintId}`)
        const data = res.data?.data || res.data || {}

        setFormData({
          name:        data.name        || '',
          phone:       data.phone       || '',
          category:    data.category    || '',
          complaint:   data.complaint   || '',
          priority:    data.priority    || '',
          assigned_to: data.assigned_to ? String(data.assigned_to) : '',
          status:      data.status      || '',
          remarks:     data.remarks     || '',
        })
      } catch (err) {
        console.error('Failed to fetch complaint record:', err)
        showToast.error('Failed to load complaint details')
        navigate('/frontoffice/complaint-register-report')
      } finally {
        setIsLoading(false)
      }
    }

    fetchRecord()
    setErrors({})
  }, [complaintId, navigate])

  /* ─── Generic field handler ─── */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev)  => ({ ...prev, [key]: '' }))
  }, [])

  /* ─── Validation ─── */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.name.trim())
      newErrors.name = t('common.validation.required', { field: t('complaintRegisterPage.form.name') })

    if (!formData.phone.trim())
      newErrors.phone = t('common.validation.required', { field: t('complaintRegisterPage.form.phone') })

    if (!formData.category.trim())
      newErrors.category = t('common.validation.required', { field: t('complaintRegisterPage.form.category') })

    if (!formData.complaint.trim())
      newErrors.complaint = t('common.validation.required', { field: t('complaintRegisterPage.form.complaint') })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ─── Save ─── */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      const basePayload = {
        name:        formData.name.trim(),
        phone:       formData.phone.trim(),
        category:    formData.category.trim(),
        complaint:   formData.complaint.trim(),
        priority:    formData.priority,
        assigned_to: formData.assigned_to || null,
        status:      formData.status,
        remarks:     formData.remarks.trim(),
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-complaintregister', {
          ...basePayload,
          CreatedUser: Number(userId),
        })
        showToast.success(t('complaintRegisterPage.toast.added'))
      } else {
        if (!complaintId) {
          showToast.error('Complaint ID is missing')
          return
        }
        await axiosInstance.post(`/update-complaintregister/${complaintId}`, {
          ...basePayload,
          ModifiedUser: Number(userId),
        })
        showToast.success(t('complaintRegisterPage.toast.updated'))
      }

      navigate('/frontoffice/complaint-register-report')
    } catch (err) {
      console.error('Save complaint failed:', err)
      showToast.error(err?.response?.data?.message || t('complaintRegisterPage.toast.error'))
    } finally {
      setIsSaving(false)
    }
  }

  /* ─── Dropdown options ─── */

  const staffOptions = staffList.map((s) => ({
    value: s.employeeName,
    label: s.employeeName,
  }))

  const selectClass = (hasError) =>
    `w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800 focus:outline-none
     focus:ring-1 focus:ring-blue-500 ${hasError ? 'border-red-500' : 'border-gray-300'} disabled:opacity-50`

  const pageTitle =
    mode === 'add'  ? 'New Complaint'  :
    mode === 'edit' ? 'Edit Complaint' : 'View Complaint'

  /* ─── Permission Gates ─── */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (mode === 'add'  && !canAdd)  return <NoAccess message={message.view} />
  if (mode === 'edit' && !canEdit) return <NoAccess message={message.view} />
  if (mode === 'view' && !canView) return <NoAccess message={message.view} />

  /* ─── Render ─── */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle={pageTitle}
        actionButtons={
          isReadOnly
            ? [
                {
                  label:   'Back',
                  onClick: () => navigate('/frontoffice/complaint-register-report'),
                  variant: 'outline',
                },
              ]
            : [
                {
                  label: isSaving ? 'Saving...' : mode === 'edit' ? 'Update' : 'Save',
                  onClick:  handleSave,
                  disabled: isSaving || isLoading,
                  variant:  'primary',
                },
                {
                  label:   'Cancel',
                  onClick: () => navigate('/frontoffice/complaint-register-report'),
                  variant: 'outline',
                },
              ]
        }
      />

      {/* ─── Form body ─── */}
      <div className="p-6 overflow-visible">
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <svg className="w-8 h-8 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12" cy="12" r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-3xl mx-auto">
  <div className="flex flex-col space-y-3">

    <div className="grid grid-cols-[120px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.name')} <span className="text-red-500">*</span></label>
      <div className="w-3/4">
        <TextInput value={formData.name} readOnly={isReadOnly} required error={errors.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="Enter complainant name" />
      </div>
    </div>

    <div className="grid grid-cols-[120px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.phone')} <span className="text-red-500">*</span></label>
      <div className="w-1/2">
        <TextInput value={formData.phone} readOnly={isReadOnly} required error={errors.phone} onChange={(e) => handleChange('phone', e.target.value)} placeholder="Enter phone number" />
      </div>
    </div>

    <div className="grid grid-cols-[120px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.category')} <span className="text-red-500">*</span></label>
      <div className="w-3/4">
        <TextInput value={formData.category} readOnly={isReadOnly} required error={errors.category} onChange={(e) => handleChange('category', e.target.value)} placeholder="Enter complaint category" />
      </div>
    </div>

    <div className="grid grid-cols-[120px_1fr] items-start gap-0">
      <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.complaint')} <span className="text-red-500">*</span></label>
      <div className="w-3/4">
        <textarea name="complaint" value={formData.complaint} onChange={(e) => handleChange('complaint', e.target.value)} placeholder="Describe the complaint" disabled={isReadOnly} rows={3} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 resize-none ${errors.complaint ? 'border-red-400' : 'border-gray-300'}`} />
        {errors.complaint && <p className="text-xs text-red-500 mt-1">{errors.complaint}</p>}
      </div>
    </div>

    <div className="grid grid-cols-[120px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.priority') || 'Priority'}</label>
      <div className="w-1/2">
        {isReadOnly ? (
          <p className="text-sm text-gray-800 px-2 py-1.5">{formData.priority || '-'}</p>
        ) : (
          <select value={formData.priority} onChange={(e) => handleChange('priority', e.target.value)} className={selectClass(false)}>
            <option value="">-- Select Priority --</option>
            {PRIORITY_OPTIONS.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
          </select>
        )}
      </div>
    </div>

    <div className="grid grid-cols-[120px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.assignedTo') || 'Assigned To'}</label>
      <div className="w-3/4">
        {isReadOnly ? (
          <p className="text-sm text-gray-800 px-2 py-1.5">{formData.assigned_to || '-'}</p>
        ) : (
          <SearchableSelect value={formData.assigned_to} onChange={(val) => handleChange('assigned_to', val)} options={staffOptions} placeholder="-- Select Employee --" />
        )}
      </div>
    </div>

    <div className="grid grid-cols-[120px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.status') || 'Status'}</label>
      <div className="w-1/2">
        {isReadOnly ? (
          <p className="text-sm text-gray-800 px-2 py-1.5">{formData.status || '-'}</p>
        ) : (
          <select value={formData.status} onChange={(e) => handleChange('status', e.target.value)} className={selectClass(false)}>
            <option value="">-- Select Status --</option>
            {STATUS_OPTIONS.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
          </select>
        )}
      </div>
    </div>

    <div className="grid grid-cols-[120px_1fr] items-start gap-0">
      <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>{t('complaintRegisterPage.form.remarks')}</label>
      <div className="w-3/4">
        <textarea name="remarks" value={formData.remarks} onChange={(e) => handleChange('remarks', e.target.value)} placeholder="Enter any remarks" disabled={isReadOnly} rows={3} className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 resize-none border-gray-300" />
      </div>
    </div>

  </div>
</div>
        )}
      </div>
    </>
  )
}

export default ComplaintRegisterForm