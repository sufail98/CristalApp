import React, { useState, useEffect, useCallback } from 'react'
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
  caller_name:  '',
  phone:        '',
  call_type:    '',
  purpose:      '',
  message:      '',
  forwarded_to: '',
}

const CALL_TYPE_OPTIONS = ['INCOMING', 'OUTGOING']

const CallLogsFormModal = ({ mode: modeProp }) => {
  const { callLogId } = useParams()
  const navigate      = useNavigate()

  const mode       = modeProp || (callLogId ? 'edit' : 'add')
  const isReadOnly = mode === 'view'

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const branchId = useSelector(
    (state) => state.auth?.userData?.branchId || state.auth?.user?.branchId || 1
  )

  const { canAdd, canEdit, message,
          loading: permLoading, fetched: permFetched } = usePermission('calls')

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
  userId: null,
})
        const data = res?.data || []
        setStaffList(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error('Failed to fetch staff:', err)
      }
    }
    fetchStaff()
  }, [branchId])

  /* ─── Fetch existing record for edit ─── */

  useEffect(() => {
    if (!callLogId) {
      setFormData(INITIAL_FORM)
      setErrors({})
      return
    }

    const fetchRecord = async () => {
      try {
        setIsLoading(true)
        const res  = await axiosInstance.get(`/calllogs-byid/${callLogId}`)
        const data = res.data?.data || res.data || {}

        setFormData({
          caller_name:  data.caller_name  || '',
          phone:        data.phone        || '',
          call_type:    data.call_type    || '',
          purpose:      data.purpose      || '',
          message:      data.message      || '',
          forwarded_to: data.forwarded_to || '',
        })
      } catch (err) {
        console.error('Failed to fetch call log:', err)
        showToast.error('Failed to load call log details')
        navigate('/frontoffice/calllog-report')
      } finally {
        setIsLoading(false)
      }
    }

    fetchRecord()
    setErrors({})
  }, [callLogId, navigate])

  /* ─── Generic field handler ─── */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev)  => ({ ...prev, [key]: '' }))
  }, [])

  /* ─── Validation ─── */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.caller_name.trim())
      newErrors.caller_name = 'Caller name is required'

    if (!formData.phone.trim())
      newErrors.phone = 'Phone is required'

    if (!formData.call_type)
      newErrors.call_type = 'Call type is required'

    if (!formData.purpose.trim())
      newErrors.purpose = 'Purpose is required'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  /* ─── Save ─── */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      const basePayload = {
        caller_name:  formData.caller_name.trim(),
        phone:        formData.phone.trim(),
        call_type:    formData.call_type,
        purpose:      formData.purpose.trim(),
        message:      formData.message?.trim()  || '',
        forwarded_to: formData.forwarded_to     || null,
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-calllogs', {
          ...basePayload,
          CreatedUser: String(userId),
        })
        showToast.success('Call log added successfully')
      } else {
        if (!callLogId) {
          showToast.error('Call Log ID is missing')
          return
        }
        await axiosInstance.post(`/update-calllogs/${callLogId}`, {
          ...basePayload,
          ModifiedUser: String(userId),
        })
        showToast.success('Call log updated successfully')
      }

      navigate('/frontoffice/calllog-report')
    } catch (err) {
      console.error('Save call log failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to save call log')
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
    mode === 'add'  ? 'New Call Log'  :
    mode === 'edit' ? 'Edit Call Log' : 'View Call Log'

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
                  onClick: () => navigate('/frontoffice/calllog-report'),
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
                  onClick: () => navigate('/frontoffice/calllog-report'),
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

              {/* Caller Name */}
              <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Caller Name <span className="text-red-500">*</span></label>
                <div className="w-3/4">
                  <TextInput value={formData.caller_name} readOnly={isReadOnly} required error={errors.caller_name} onChange={(e) => handleChange('caller_name', e.target.value)} placeholder="Enter caller name" />
                </div>
              </div>

              {/* Phone */}
              <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Phone <span className="text-red-500">*</span></label>
                <div className="w-1/2">
                  <TextInput value={formData.phone} readOnly={isReadOnly} required error={errors.phone} onChange={(e) => handleChange('phone', e.target.value)} placeholder="Enter phone number" />
                </div>
              </div>

              {/* Call Type */}
              <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Call Type <span className="text-red-500">*</span></label>
                <div className="w-1/2">
                  {isReadOnly ? (
                    <p className="text-sm text-gray-800 px-2 py-1.5">{formData.call_type || '-'}</p>
                  ) : (
                    <>
                      <select value={formData.call_type} onChange={(e) => handleChange('call_type', e.target.value)} className={selectClass(!!errors.call_type)}>
                        <option value="">-- Select Call Type --</option>
                        {CALL_TYPE_OPTIONS.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
                      </select>
                      {errors.call_type && <p className="text-xs text-red-500 mt-0.5">{errors.call_type}</p>}
                    </>
                  )}
                </div>
              </div>

              {/* Purpose */}
              <div className="grid grid-cols-[120px_1fr] items-start gap-0">
                <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>Purpose <span className="text-red-500">*</span></label>
                <div className="w-3/4">
                  <textarea name="purpose" value={formData.purpose} onChange={(e) => handleChange('purpose', e.target.value)} placeholder="Enter purpose" disabled={isReadOnly} rows={3} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 resize-none ${errors.purpose ? 'border-red-400' : 'border-gray-300'}`} />
                  {errors.purpose && <p className="text-xs text-red-500 mt-1">{errors.purpose}</p>}
                </div>
              </div>

              {/* Message */}
              <div className="grid grid-cols-[120px_1fr] items-start gap-0">
                <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>Message</label>
                <div className="w-3/4">
                  <textarea name="message" value={formData.message} onChange={(e) => handleChange('message', e.target.value)} placeholder="Enter message" disabled={isReadOnly} rows={3} className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 resize-none border-gray-300" />
                </div>
              </div>

              {/* Forwarded To */}
              <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Forwarded To</label>
                <div className="w-3/4">
                  {isReadOnly ? (
                    <p className="text-sm text-gray-800 px-2 py-1.5">{formData.forwarded_to || '-'}</p>
                  ) : (
                    <SearchableSelect value={formData.forwarded_to} onChange={(val) => handleChange('forwarded_to', val)} options={staffOptions} placeholder="-- Select Employee --" />
                  )}
                </div>
              </div>

            </div>{/* /flex */}
          </div>
        )}
      </div>
    </>
  )
}

export default CallLogsFormModal