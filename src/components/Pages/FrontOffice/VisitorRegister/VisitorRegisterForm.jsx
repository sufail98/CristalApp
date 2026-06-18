// src/components/Pages/FrontOffice/VisitorRegisterForm.jsx
import React, { useState, useEffect, useRef } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import Navbar from '../../../Common/Navbar'
import Textinput from '../../../Common/LayOut/Textinput'
import Textarea from '../../../Common/LayOut/Textarea'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { useSelector } from 'react-redux'
import { apps } from '../../../../utils/menuData'
import { FaSave, FaTimes } from 'react-icons/fa'

const BRANCH_ID = 1

const initialFormData = {
  visitorName: '',
  Address: '',
  Phone: '',
  idProof: null,          // ← null by default, not ''
  purpose: '',
  person_to_meet: '',
  in_time: '',
  out_time: '',
  remarks: '',
  Status: true,
}

const VisitorRegisterForm = () => {
  const { visitorId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const firstFieldRef = useRef(null)

  const { menus = [], visitorData } = location.state || {}

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

    const { canAdd, canEdit, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('visitorRegister')

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const appMenus = frontOfficeApp?.menus || menus || []

  const mode = visitorId ? 'edit' : 'add'
  const isEditMode = mode === 'edit'
  const pageTitle = isEditMode
    ? t('menus.visitor.modal.edit') || 'Edit Visitor'
    : t('menus.visitor.modal.add') || 'Add Visitor'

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

  const [formData, setFormData]     = useState(initialFormData)
  const [idProofFile, setIdProofFile] = useState(null)   // holds actual File object
  const [loading, setLoading]       = useState(false)
  const [isSaving, setIsSaving]     = useState(false)
  const [errors, setErrors]         = useState({})
  const [staffList, setStaffList] = useState([])

  /* ================= HELPERS ================= */

  const formatDateTimeForInput = (dateString) => {
    if (!dateString) return ''
    try {
      const date = new Date(dateString)
      return date.toLocaleString('sv-SE', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit', 
        hour: '2-digit', 
        minute: '2-digit' 
      }).replace(' ', 'T')
    } catch {
      return ''
    }
  }

  // Maps any API/state object → form shape, safely handling null fields
  const mapToForm = (data) => ({
    visitorName:    data.visitorName    ?? '',
    Address:        data.Address        ?? '',
    Phone:          data.Phone          ?? '',
    idProof:        data.idProof        ?? null,   // keep null if absent
    purpose:        data.purpose        ?? '',
    person_to_meet: data.person_to_meet != null ? String(data.person_to_meet) : '',
    in_time:        formatDateTimeForInput(data.in_time),
    out_time:       formatDateTimeForInput(data.out_time),
    remarks:        data.remarks        ?? '',
    Status:         data.Status === true || data.Status === 1,
  })

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && visitorId) {
      fetchVisitorData()
    } else if (visitorData) {
      setFormData(mapToForm(visitorData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [visitorId, isEditMode])

  const fetchVisitorData = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get(`/visitorsregister-byid/${visitorId}`)
      const data = res?.data?.data || res?.data
      if (data) setFormData(mapToForm(data))
    } catch (err) {
      console.error('Fetch Visitor ERROR:', err)
      showToast.error(t('menus.visitor.toast.error') || 'Failed to load visitor data')
      navigate('/frontoffice/visitor-register-report')
    } finally {
      setLoading(false)
    }
  }

  /* ================= KEYBOARD SHORTCUT — Ctrl+S ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [formData, idProofFile])  // ← include idProofFile so Ctrl+S always has latest file

  useEffect(() => {
  const fetchStaff = async () => {
    try {
      const res = await axiosInstance.post(`/employees`, {
  branchId: Number(selectedBranchId),
  userId:null,
})
const data = res?.data || []
      setStaffList(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to fetch staff:', err)
    }
  }
  fetchStaff()
}, [])

  /* ================= FORM HANDLERS ================= */

  // Handles all Textinput / Textarea / datetime-local changes uniformly
  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  // ✅ File input — stores actual File object in idProofFile state
  //    formData.idProof only stores the display name (not sent to API directly)
  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      setIdProofFile(file)                                          // ← real File object
      setFormData((prev) => ({ ...prev, idProof: file.name }))     // ← display name only
    } else {
      setIdProofFile(null)
      setFormData((prev) => ({ ...prev, idProof: null }))
    }
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    const req = t('common.validation.required') || 'Required'

    if (!formData.visitorName?.trim())    newErrors.visitorName    = req
    if (!formData.Address?.trim())        newErrors.Address        = req
    if (!formData.Phone?.trim())          newErrors.Phone          = req
    if (!formData.purpose?.trim())        newErrors.purpose        = req
    if (!formData.person_to_meet?.trim()) newErrors.person_to_meet = req
    if (!formData.in_time)                newErrors.in_time        = req

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return
    if (!validateForm()) {
      showToast.error(t('common.validation.fillRequired') || 'Please fill all required fields')
      return
    }

    // ✅ Use FormData so the file is sent as multipart/form-data
    //    JSON.stringify() would turn the File object into null
    const payload = new FormData()

    payload.append('visitorName',    formData.visitorName)
    payload.append('Address',        formData.Address)
    payload.append('Phone',          formData.Phone)
    payload.append('purpose',        formData.purpose)
    payload.append('person_to_meet', formData.person_to_meet)
    payload.append('in_time',        formData.in_time ? new Date(formData.in_time).toISOString() : '')
    payload.append('out_time',       formData.out_time ? new Date(formData.out_time).toISOString() : '')
    payload.append('remarks',        formData.remarks ?? '')
    payload.append('Status',         formData.Status ? '1' : '0')
    payload.append('branchId',       String(selectedBranchId))

    if (isEditMode) {
      payload.append('ModifiedUser', String(userId))
    } else {
      payload.append('CreatedUser',  String(userId))
    }

    // ✅ Append actual File object — Laravel reads this via $request->file('idProof')
    if (idProofFile instanceof File) {
      payload.append('idProof', idProofFile)
    }
    // ✅ Edit mode: no new file chosen → send existing stored path so backend keeps it
    else if (isEditMode && formData.idProof) {
      payload.append('existingIdProof', formData.idProof)
    }
    // ✅ Add mode: no file chosen → idProof stays null in DB (don't append anything)

    try {
      setIsSaving(true)

      if (isEditMode) {
        await axiosInstance.post(
          `/update-visitorsregister/${visitorId}`,
          payload,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        )
        showToast.success(t('menus.visitor.toast.updated') || 'Visitor updated successfully')
      } else {
        await axiosInstance.post(
          '/save-visitorsregister',
          payload,
          { headers: { 'Content-Type': 'multipart/form-data' } }
        )
        showToast.success(t('menus.visitor.toast.added') || 'Visitor added successfully')
      }

      navigate('/frontoffice/visitor-register-report', { state: { menus: appMenus } })
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(
        err?.response?.data?.message ||
          t('menus.visitor.toast.error') ||
          'Save failed'
      )
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= RENDER ================= */

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Navbar
  menus={appMenus}
  pageTitle="Front Office"
  subTitle={pageTitle}
  actionButtons={[
    {
      label: 'Close',
      onClick: () => navigate('/frontoffice/visitor-register-report', { state: { menus: appMenus } }),
      icon: <FaTimes size={14} />,
      disabled: isSaving,
    },
    {
      label: isSaving
        ? isEditMode ? 'Updating...' : 'Saving...'
        : isEditMode ? t('common.actions.update') || 'Update' : t('common.actions.save') || 'Save',
      onClick: handleSave,
      icon: <FaSave size={14} />,
      disabled: isSaving || loading,
    },
  ]}
/>

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex-1 flex justify-center items-center">
              <span className="text-sm text-gray-500">
                {t('common.loading') || 'Loading...'}
              </span>
            </div>
          ) : (
            <>
              {/* Form Body */}
              <div className="flex-1 overflow-auto px-5 py-4">
  <div className="flex flex-col space-y-3 justify-center max-w-2xl mx-auto">

    {/* Visitor Name */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        Visitor Name <span className="text-red-500">*</span>
      </label>
      <div className="w-1/1">
        <Textinput
          ref={firstFieldRef}
          name="visitorName"
          value={formData.visitorName}
          onChange={handleChange}
          placeholder="Enter visitor name"
          error={errors.visitorName}
          disabled={loading}
        />
      </div>
    </div>

    {/* Phone */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        Phone <span className="text-red-500">*</span>
      </label>
      <div className="w-1/1">
        <Textinput
          name="Phone"
          value={formData.Phone}
          onChange={handleChange}
          placeholder="Enter phone number"
          error={errors.Phone}
          disabled={loading}
        />
      </div>
    </div>

    {/* Purpose */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        Purpose <span className="text-red-500">*</span>
      </label>
      <div className="w-1/1">
        <Textinput
          name="purpose"
          value={formData.purpose}
          onChange={handleChange}
          placeholder="e.g., Meeting, Delivery"
          error={errors.purpose}
          disabled={loading}
        />
      </div>
    </div>

    {/* Person to Meet */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        Person to Meet <span className="text-red-500">*</span>
      </label>
      <div className="w-1/1">
        <select
          name="person_to_meet"
          value={formData.person_to_meet}
          onChange={handleChange}
          disabled={loading}
          className={`w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800
            focus:outline-none focus:ring-1 focus:ring-blue-500
            disabled:bg-gray-100 disabled:text-gray-400
            ${errors.person_to_meet ? 'border-red-500' : 'border-gray-300'}`}
        >
          <option value="">-- Select Person --</option>
          {staffList.map((staff) => (
            <option key={staff.id} value={staff.employeeName}>
              {staff.employeeName}
            </option>
          ))}
        </select>
        {errors.person_to_meet && (
          <p className="text-xs text-red-500 mt-0.5">{errors.person_to_meet}</p>
        )}
      </div>
    </div>

    {/* Address */}
    <div className="grid grid-cols-[150px_1fr] items-start gap-0">
      <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>
        Address <span className="text-red-500">*</span>
      </label>
      <div className="w-1/1">
        <Textarea
          name="Address"
          value={formData.Address}
          onChange={handleChange}
          placeholder="Enter address"
          rows={3}
          error={errors.Address}
          disabled={loading}
        />
      </div>
    </div>

    {/* ID Proof */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        ID Proof
      </label>
      <div className="w-1/1">
        <div className="border border-gray-300 rounded px-2 py-1.5 text-sm bg-white flex items-center gap-2 h-[34px] overflow-hidden">
          <label className="cursor-pointer shrink-0 bg-blue-50 text-blue-700 text-xs font-medium px-3 py-1 rounded hover:bg-blue-100 transition whitespace-nowrap">
            Choose File
            <input
              type="file"
              name="idProof"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              disabled={loading}
              className="hidden"
            />
          </label>
          <span className="text-xs text-gray-500 truncate">
            {idProofFile ? idProofFile.name : formData.idProof ? formData.idProof : 'No file chosen'}
          </span>
          {(idProofFile || formData.idProof) && (
            <button
              type="button"
              onClick={() => {
                setIdProofFile(null)
                setFormData((prev) => ({ ...prev, idProof: null }))
              }}
              className="ml-auto text-gray-400 hover:text-red-500 text-xs shrink-0"
              title="Clear"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>

    {/* Check-in Time */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        Check-in Time <span className="text-red-500">*</span>
      </label>
      <div className="w-1/2">
        <input
          type="datetime-local"
          name="in_time"
          value={formData.in_time}
          onChange={handleChange}
          disabled={loading}
          className={`w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800
            focus:outline-none focus:ring-1 focus:ring-blue-500
            disabled:bg-gray-100 disabled:text-gray-400
            ${errors.in_time ? 'border-red-500' : 'border-gray-300'}`}
        />
        {errors.in_time && (
          <p className="text-xs text-red-500 mt-0.5">{errors.in_time}</p>
        )}
      </div>
    </div>

    {/* Check-out Time */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        Check-out Time
      </label>
      <div className="w-1/2">
        <input
          type="datetime-local"
          name="out_time"
          value={formData.out_time}
          onChange={handleChange}
          min={formData.in_time || undefined}
          disabled={loading}
          className={`w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800
            focus:outline-none focus:ring-1 focus:ring-blue-500
            disabled:bg-gray-100 disabled:text-gray-400
            border-gray-300`}
        />
      </div>
    </div>

    {/* Remarks */}
    <div className="grid grid-cols-[150px_1fr] items-start gap-0">
      <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>
        Remarks
      </label>
      <div className="w-1/1">
        <Textarea
          name="remarks"
          value={formData.remarks}
          onChange={handleChange}
          placeholder="Enter any additional remarks"
          rows={3}
          disabled={loading}
        />
      </div>
    </div>

    {/* Status */}
    <div className="grid grid-cols-[150px_1fr] items-center gap-0">
      <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
        Active
      </label>
      <div className="flex items-center">
        <input
          type="checkbox"
          id="status"
          checked={formData.Status}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, Status: e.target.checked }))
          }
          disabled={loading}
          className="w-4 h-4 accent-blue-600 cursor-pointer"
        />
      </div>
    </div>

  </div>
</div>

              {/* Footer */}
              {/* <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-200 bg-gray-50 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/frontoffice/visitors', { state: { menus: appMenus } })}
                  disabled={isSaving}
                  className="px-5 py-2 text-sm rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50 font-medium transition"
                >
                  {t('common.actions.cancel') || 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving || loading}
                  className="px-5 py-2 text-sm rounded bg-blue-600 hover:bg-blue-700 text-white font-medium disabled:opacity-50 transition"
                >
                  {isSaving
                    ? t('common.saving') || 'Saving...'
                    : `${isEditMode
                        ? t('common.actions.update') || 'Update'
                        : t('common.actions.save') || 'Save'
                      } (Ctrl+S)`}
                </button>
              </div> */}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default VisitorRegisterForm