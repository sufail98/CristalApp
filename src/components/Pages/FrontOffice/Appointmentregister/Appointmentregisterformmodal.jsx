import React, { useState, useEffect, useCallback } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import SearchableSelect from '../../../Common/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'

const INITIAL_FORM = {
  visitor_id:   '',
  visitorName:  '',
  Address:      '',
  Phone:        '',
  idProof:      null,
  staff_id:     '',
  meeting_date: '',
  meeting_time: '',
  purpose:      '',
  status:       'Scheduled',
}

const STATUS_OPTIONS = ['Scheduled', 'Completed', 'Cancelled']

const STATUS_COLORS = {
  Scheduled: 'bg-blue-100 text-blue-800',
  Completed: 'bg-green-100 text-green-800',
  Cancelled: 'bg-red-100  text-red-700',
}

const AppointmentRegisterForm = ({ mode: modeProp }) => {
  const { appointmentId } = useParams()
  const navigate          = useNavigate()

  // Derive mode: prop wins (for view route), else infer from URL
  const mode = modeProp || (appointmentId ? 'edit' : 'add')
  const isReadOnly = mode === 'view'

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const branchId = useSelector(
    (state) => state.auth?.userData?.branchId || state.auth?.user?.branchId || 1
  )
  const { canAdd, canEdit, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('appointments')

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  const [formData, setFormData]       = useState(INITIAL_FORM)
  const [errors, setErrors]           = useState({})
  const [isSaving, setIsSaving]       = useState(false)
  const [isLoading, setIsLoading]     = useState(false)
  const [staffList, setStaffList]     = useState([])
  
  const [idProofFile, setIdProofFile] = useState(null)

  /* ─── Helpers ─── */

  const normalizeDateForInput = (value) => {
    if (!value) return ''
    if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      const [d, m, y] = value.split('-')
      return `${y}-${m}-${d}`
    }
    try   { return new Date(value).toISOString().split('T')[0] }
    catch { return '' }
  }

  const normalizeTimeForInput = (value) => {
    if (!value) return ''
    try {
      const d = new Date(value)
      if (isNaN(d)) return ''
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    } catch { return '' }
  }

  /* ─── Fetch Staff ─── */

  useEffect(() => {
  const fetchStaff = async () => {
    try {
      const res  = await axiosInstance.post(`/employees`, {
        branchId: branchId,
        userId: null,
      })
      const data = res?.data || []
      setStaffList(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to fetch staff:', err)
    }
  }
  fetchStaff()
}, [branchId, userId])

  /* ─── Fetch Visitors ─── */

  

  /* ─── Fetch existing record for edit / view ─── */

  useEffect(() => {
    if (!appointmentId) {
      setFormData(INITIAL_FORM)
      setErrors({})
      setIdProofFile(null)
      return
    }

    const fetchRecord = async () => {
      try {
        setIsLoading(true)
        const res  = await axiosInstance.get(`/appointmentregister-byid/${appointmentId}`)
        const data = res.data?.data || res.data || {}

        setFormData({
          visitor_id:   data.visitor_id   ? String(data.visitor_id) : '',
          visitorName:  data.visitorName  || '',
          Address:      data.Address      || '',
          Phone:        data.Phone        || '',
          idProof:      data.idProof      || null,
          staff_id:     data.staff_id     || '',
          meeting_date: normalizeDateForInput(data.meeting_date),
          meeting_time: normalizeTimeForInput(data.meeting_time),
          purpose:      data.purpose      || '',
          status:       STATUS_OPTIONS.includes(data.status) ? data.status : 'Scheduled',
        })
      } catch (err) {
        console.error('Failed to fetch appointment record:', err)
        showToast.error('Failed to load appointment details')
        navigate('/frontoffice/appointment-register-report')
      } finally {
        setIsLoading(false)
      }
    }

    fetchRecord()
    setErrors({})
    setIdProofFile(null)
  }, [appointmentId, navigate])

  /* ─── Visitor selection ─── */

 

  /* ─── Generic field handler ─── */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev)  => ({ ...prev, [key]: '' }))
  }, [])

  /* ─── File handler ─── */

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setIdProofFile(file)
      setFormData((prev) => ({ ...prev, idProof: file.name }))
    } else {
      setIdProofFile(null)
      setFormData((prev) => ({ ...prev, idProof: null }))
    }
  }

  const clearFile = () => {
    setIdProofFile(null)
    setFormData((prev) => ({ ...prev, idProof: null }))
  }

  /* ─── Validation ─── */

const validate = useCallback(() => {
  const newErrors = {}
  if (!formData.visitorName.trim()) newErrors.visitorName = 'Visitor name is required'  // ✅ was visitor_id
  if (!formData.Phone.trim())       newErrors.Phone        = 'Phone is required'
  if (!formData.staff_id.trim())    newErrors.staff_id     = 'Please select a staff / host'
  if (!formData.meeting_date)       newErrors.meeting_date = 'Meeting date is required'
  if (!formData.meeting_time)       newErrors.meeting_time = 'Meeting time is required'
  if (!formData.purpose.trim())     newErrors.purpose      = 'Purpose is required'
  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}, [formData])

  /* ─── Build Payload ─── */

 const buildPayload = (isEdit) => {
  // ✅ Keep the date as YYYY-MM-DD — PostgreSQL expects this
  const formattedDate = formData.meeting_date   // e.g. "2026-04-21"

  const formattedTime =
    formData.meeting_date && formData.meeting_time
      ? `${formData.meeting_date} ${formData.meeting_time}:00`
      : ''

  const payload = new FormData()
  payload.append('visitorName',  formData.visitorName.trim())
  payload.append('Address',      formData.Address.trim())
  payload.append('Phone',        formData.Phone.trim())
  payload.append('staff_id',     formData.staff_id)
  payload.append('meeting_date', formattedDate)   // ✅ "2026-04-21"
  payload.append('meeting_time', formattedTime)   // ✅ "2026-04-21 09:51:00"
  payload.append('purpose',      formData.purpose.trim())
  payload.append('status',       formData.status)
  payload.append('branchId',     String(branchId))
  payload.append(isEdit ? 'ModifiedUser' : 'CreatedUser', String(userId))

  if (idProofFile instanceof File) {
    payload.append('idProof', idProofFile)
  } else if (isEdit && formData.idProof) {
    payload.append('existingIdProof', formData.idProof)
  }

  return payload
}

  /* ─── Save ─── */

  const multipartHeaders = { headers: { 'Content-Type': 'multipart/form-data' } }

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await axiosInstance.post('/save-appointmentregister', buildPayload(false), multipartHeaders)
        showToast.success('Appointment added successfully')
      } else {
        if (!appointmentId) {
          showToast.error('Appointment ID is missing')
          return
        }
        await axiosInstance.post(
          `/update-appointmentregister/${appointmentId}`,
          buildPayload(true),
          multipartHeaders
        )
        showToast.success('Appointment updated successfully')
      }

      navigate('/frontoffice/appointment-register-report')
    } catch (err) {
      console.error('Save appointment failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to save appointment')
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
    mode === 'add'  ? 'New Appointment'  :
    mode === 'edit' ? 'Edit Appointment' : 'View Appointment'

  /* ─── Permission Gates ─── */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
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
                  label: 'Back',
                  onClick: () => navigate('/frontoffice/appointment-register-report'),
                  variant: 'outline',
                },
              ]
            : [
                {
                  label: isSaving ? 'Saving...' : mode === 'edit' ? 'Update' : 'Save',
                  onClick: handleSave,
                  disabled: isSaving || isLoading,
                  variant: 'primary',
                },
                {
                  label: 'Cancel',
                  onClick: () => navigate('/frontoffice/appointment-register-report'),
                  variant: 'outline',
                },
              ]
        }
      />

      {/* ─── Form body ─── */}
      <div className="p-6 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <svg
              className="w-8 h-8 animate-spin text-blue-500"
              fill="none"
              viewBox="0 0 24 24"
            >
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

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Visitor Name <span className="text-red-500">*</span></label>
      <div className="w-3/4">
        <TextInput value={formData.visitorName} readOnly={isReadOnly} error={errors.visitorName} onChange={(e) => handleChange('visitorName', e.target.value)} placeholder="Enter visitor name" />
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Phone <span className="text-red-500">*</span></label>
      <div className="w-1/2">
        <TextInput value={formData.Phone} readOnly={isReadOnly} required error={errors.Phone} onChange={(e) => handleChange('Phone', e.target.value)} placeholder="Enter phone number" />
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Address</label>
      <div className="w-3/4">
        <TextInput value={formData.Address} readOnly={isReadOnly} onChange={(e) => handleChange('Address', e.target.value)} placeholder="Enter address" />
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>ID Proof</label>
      <div className="w-1/2">
        {isReadOnly ? (
          formData.idProof ? (
            <a href={`/storage/${formData.idProof}`} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline truncate px-2 py-1.5">📄 {formData.idProof}</a>
          ) : (
            <p className="text-sm text-gray-400 px-2 py-1.5 italic">No document uploaded</p>
          )
        ) : (
          <div className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white flex items-center gap-2 h-[38px] overflow-hidden">
            <label className="cursor-pointer shrink-0 bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1 rounded hover:bg-blue-100 transition whitespace-nowrap">
              Choose File
              <input type="file" accept="image/*,.pdf,.doc,.docx" onChange={handleFileChange} className="hidden" />
            </label>
            <span className="text-xs text-gray-500 truncate flex-1">{idProofFile ? idProofFile.name : formData.idProof ? formData.idProof : 'No file chosen'}</span>
            {(idProofFile || formData.idProof) && (
              <button type="button" onClick={clearFile} className="ml-auto text-gray-400 hover:text-red-500 text-xs shrink-0" title="Remove file">✕</button>
            )}
          </div>
        )}
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Staff <span className="text-red-500">*</span></label>
      <div className="w-3/4">
        {isReadOnly ? (
          <p className="text-sm text-gray-800 px-2 py-1.5">{formData.staff_id || '-'}</p>
        ) : (
          <>
            <SearchableSelect value={formData.staff_id} onChange={(val) => handleChange('staff_id', val)} options={staffOptions} placeholder="-- Select Staff --" required />
            {errors.staff_id && <p className="text-xs text-red-500 mt-1">{errors.staff_id}</p>}
          </>
        )}
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Meeting Date <span className="text-red-500">*</span></label>
      <div className="w-1/2">
        <TextInput type="date" value={formData.meeting_date} readOnly={isReadOnly} required error={errors.meeting_date} onChange={(e) => handleChange('meeting_date', e.target.value)} />
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Meeting Time <span className="text-red-500">*</span></label>
      <div className="w-1/2">
        <TextInput type="time" value={formData.meeting_time} readOnly={isReadOnly} required error={errors.meeting_time} onChange={(e) => handleChange('meeting_time', e.target.value)} />
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-start gap-0">
      <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>Purpose <span className="text-red-500">*</span></label>
      <div className="w-3/4">
        <textarea name="purpose" value={formData.purpose} onChange={(e) => handleChange('purpose', e.target.value)} placeholder="e.g., Meeting, Interview, Consultation" disabled={isReadOnly} rows={3} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 resize-none ${errors.purpose ? 'border-red-400' : 'border-gray-300'}`} />
        {errors.purpose && <p className="text-xs text-red-500 mt-1">{errors.purpose}</p>}
      </div>
    </div>

    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Status <span className="text-red-500">*</span></label>
      <div className="w-1/2">
        {isReadOnly ? (
          <span className={`inline-flex w-fit px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[formData.status] || 'bg-gray-100 text-gray-700'}`}>{formData.status || '-'}</span>
        ) : (
          <select value={formData.status} onChange={(e) => handleChange('status', e.target.value)} className={selectClass(false)}>
            {STATUS_OPTIONS.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
          </select>
        )}
      </div>
    </div>

  </div>
</div>
        )}
      </div>
    </>
  )
}

export default AppointmentRegisterForm