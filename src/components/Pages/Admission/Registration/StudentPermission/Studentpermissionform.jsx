
import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import Textinput from '../../../../Common/LayOut/Textinput'
import Textarea from '../../../../Common/LayOut/Textarea'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { FaSave, FaTimes } from 'react-icons/fa'
import { fetchAccYears } from '../../../../../redux/slice/accYearSlice'
import StudentSelectionModal from './StudentSelectionModal'

const BRANCH_ID = 1

const PERMISSION_TYPES = ['Late Coming', 'Early going']
const ACCEPTED_FILE_TYPES = 'image/*,.pdf,.doc,.docx'

const initialFormData = {
  accyear:             '',
  admno:               '',
  permissiontype:      '',
  permissiondate:      '',
  permissiontime:      '',
  issuedtime:          '',
  reason:              '',
  collectedby:         '',
  relation:            '',   // ← now a free-text field

  mobileno:            '',
  permissionbystaffid: '',
  narration:           '',
  Status:              true,
}

const StudentPermissionForm = () => {
  const { permissionId } = useParams()
  const navigate         = useNavigate()
  const location         = useLocation()
  const { t }            = useTranslation()
  const dispatch         = useDispatch()
  const firstFieldRef    = useRef(null)

  const { menus = [], permissionData } = location.state || {}

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  // ── Active academic year from Redux ──────────────────────────
  const accYearsData = useSelector((state) => state.accYear?.accYears || [])
  const activeYear   = accYearsData.find((i) => i.status === true)

  const studentsApp = apps.find((app) => app.url === 'students/dashboard')
  const appMenus    = studentsApp?.menus || menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('studentpermission')

  const mode       = permissionId ? 'edit' : 'add'
  const isEditMode = mode === 'edit'
  const pageTitle  = isEditMode ? 'Edit Student Permission' : 'Add Student Permission'

  const [formData, setFormData]   = useState(initialFormData)
  const [loading, setLoading]     = useState(false)
  const [isSaving, setIsSaving]   = useState(false)
  const [errors, setErrors]       = useState({})
  const [staffList, setStaffList]     = useState([])
  const [idProofFile, setIdProofFile] = useState(null)   // { file, previewUrl, name }
  const idProofInputRef               = useRef(null)

  // ── Student selection modal ───────────────────────────────────
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  /* ================= HELPERS ================= */

  const mapToForm = (data) => ({
    accyear:             data.accyear             ?? '',
    admno:               data.admno               ?? '',
    permissiontype:      data.permissiontype       ?? '',
    permissiondate:      data.permissiondate       ? data.permissiondate.slice(0, 10) : '',
    permissiontime:      data.permissiontime       ?? '',
    issuedtime:          data.issuedtime           ?? '',
    reason:              data.reason               ?? '',
    collectedby:         data.collectedby          ?? '',
    relation:            data.relation             ?? '',
    idproof:             data.idproof              ?? '',
    idproof:             data.idproof              ?? '',
    mobileno: data.mobileno ?? '',
    permissionbystaffid: data.permissionbystaffid != null ? String(data.permissionbystaffid) : '',
    narration:           data.narration            ?? '',
    Status:              data.Status === true || data.Status === 1,
  })

  /* ================= LOAD ACC YEARS ================= */

  useEffect(() => {
    dispatch(fetchAccYears(selectedBranchId))
  }, [dispatch, selectedBranchId])

  // Sync active year into formData whenever it resolves (add mode only)
  useEffect(() => {
    if (!isEditMode && activeYear?.AccYear) {
      setFormData((prev) => ({ ...prev, accyear: activeYear.AccYear }))
    }
  }, [activeYear?.AccYear, isEditMode])

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && permissionId) {
      fetchPermissionData()
    } else if (permissionData) {
      setFormData(mapToForm(permissionData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [permissionId, isEditMode])

  const fetchPermissionData = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/student-permission/get-by-id/${permissionId}`)
      const data = res?.data?.data || res?.data
      if (data) setFormData(mapToForm(data))
    } catch (err) {
      console.error('Fetch Permission ERROR:', err)
      showToast.error('Failed to load permission data')
      navigate('/students/student-permissions')
    } finally {
      setLoading(false)
    }
  }

  /* ================= FETCH STAFF ================= */

  useEffect(() => {
    const fetchStaff = async () => {
      try {
       const res = await axiosInstance.post(`/employees`, {
  branchId: selectedBranchId,
  userId: null,
})
        const data = res?.data || []
        setStaffList(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error('Failed to fetch staff:', err)
      }
    }
    fetchStaff()
  }, [])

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
  }, [formData])

  /* ================= FORM HANDLERS ================= */

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  // ── Admission number search ───────────────────────────────────
  const handleAdmnoKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (formData.admno?.trim()) {
        // keep typed value; modal not needed
      } else {
        setIsStudentModalOpen(true)
      }
    }
  }

  const handleSelectStudent = (admno) => {
    setFormData((prev) => ({ ...prev, admno }))
    setIsStudentModalOpen(false)
    if (errors.admno) setErrors((prev) => ({ ...prev, admno: '' }))
  }

  // ── ID Proof file handler ─────────────────────────────────────
  const handleIdProofChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    const isImage = file.type.startsWith('image/')
    const previewUrl = isImage ? URL.createObjectURL(file) : null

    setIdProofFile({ file, previewUrl, name: file.name })
    setFormData((prev) => ({ ...prev, idproof: file.name }))
  }

  const handleRemoveIdProof = () => {
    if (idProofFile?.previewUrl) URL.revokeObjectURL(idProofFile.previewUrl)
    setIdProofFile(null)
    setFormData((prev) => ({ ...prev, idproof: '' }))
    if (idProofInputRef.current) idProofInputRef.current.value = ''
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    const req       = 'Required'

    if (!formData.accyear?.trim())         newErrors.accyear         = req
    if (!formData.admno?.trim())           newErrors.admno           = req
    if (!formData.permissiontype?.trim())  newErrors.permissiontype  = req
    if (!formData.permissiondate)          newErrors.permissiondate  = req
    if (!formData.permissiontime)          newErrors.permissiontime  = req
    if (!formData.reason?.trim())          newErrors.reason          = req
    if (!formData.mobileno?.trim())        newErrors.mobileno        = req

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return
    if (!validateForm()) {
      showToast.error('Please fill all required fields')
      return
    }

    const payload = {
      accyear:             formData.accyear,
      admno:               formData.admno,
      permissiontype:      formData.permissiontype,
      permissiondate:      formData.permissiondate,
      permissiontime:      formData.permissiontime,
      issuedtime:          formData.issuedtime || null,
      reason:              formData.reason,
      collectedby:         formData.collectedby || null,
      relation:            formData.relation    || null,
      idproof:             formData.idproof     || null,
      mobileno:            formData.mobileno,
      permissionbystaffid: formData.permissionbystaffid ? Number(formData.permissionbystaffid) : null,
      narration:           formData.narration   || null,
      userId: null,
      branchid:            selectedBranchId,
    
      Status:              formData.Status ? 1 : 0,
    }

    if (isEditMode) {
      payload.modifieduser = String(userId)
    } else {
      payload.createduser  = String(userId)
    }

    try {
      setIsSaving(true)

      if (isEditMode) {
        await axiosInstance.post(`/student-permission/update/${permissionId}`, payload)
        showToast.success('Student permission updated successfully')
      } else {
        await axiosInstance.post('/student-permission/store', payload)
        showToast.success('Student permission added successfully')
      }

      navigate('/students/student-permission', { state: { menus: appMenus } })
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(err?.response?.data?.message || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= SHARED SELECT CLASS ================= */

  const selectClass = (field) =>
    `w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-500 ${
      errors[field] ? 'border-red-500' : 'border-gray-300'
    }`

  /* ================= RENDER ================= */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <div className="flex flex-col h-screen overflow-hidden">

      {/* ── Student Selection Modal ── */}
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={handleSelectStudent}
        branchId={selectedBranchId}
      />

      <Navbar
        menus={appMenus}
        pageTitle="Students"
        subTitle={pageTitle}
        actionButtons={[
          {
            label: 'Close',
            onClick: () => navigate('/students/student-permission', { state: { menus: appMenus } }),
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...( (isEditMode ? canEdit : canAdd) ? [{
            label: isSaving
              ? isEditMode ? 'Updating...' : 'Saving...'
              : isEditMode ? 'Update' : 'Save',
            onClick: handleSave,
            icon: <FaSave size={14} />,
            disabled: isSaving || loading,
          }] : []),
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">

          {/* Card Header */}
          <div className="flex items-center px-5 py-3 border-b border-gray-200 shrink-0">
            <h2 className="text-sm font-semibold text-gray-800">{pageTitle}</h2>
          </div>

          {loading ? (
            <div className="flex-1 flex justify-center items-center">
              <span className="text-sm text-gray-500">Loading...</span>
            </div>
          ) : (
            <>
              {/* Form Body */}
              <div className="flex-1 overflow-auto px-5 py-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

                  {/* ── Row 1: Acc Year · Adm No · Permission Type · Permission Date ── */}

                  {/* 1. Academic Year — auto-filled from active year */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Academic Year <span className="text-red-500">*</span>
                    </label>
                    <Textinput
                      ref={firstFieldRef}
                      name="accyear"
                      value={formData.accyear}
                      onChange={handleChange}
                      placeholder="e.g. 2025-2026"
                      error={errors.accyear}
                      disabled={loading}
                    />
                  </div>

                  {/* 2. Admission No — searchable via modal */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Admission No <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-1">
                      <Textinput
                        name="admno"
                        value={formData.admno}
                        onChange={handleChange}
                        onKeyDown={handleAdmnoKeyDown}
                        placeholder="e.g. A001"
                        error={errors.admno}
                        disabled={loading}
                        className="flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setIsStudentModalOpen(true)}
                        disabled={loading}
                        title="Browse students"
                        className="px-2.5 py-1.5 text-xs rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-600 disabled:opacity-50 transition shrink-0"
                      >
                        🔍
                      </button>
                    </div>
                    {errors.admno && (
                      <p className="text-xs text-red-500 mt-0.5">{errors.admno}</p>
                    )}
                  </div>

                  {/* 3. Permission Type */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Permission Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="permissiontype"
                      value={formData.permissiontype}
                      onChange={handleChange}
                      disabled={loading}
                      className={selectClass('permissiontype')}
                    >
                      <option value="">-- Select Type --</option>
                      {PERMISSION_TYPES.map((pt) => (
                        <option key={pt} value={pt}>{pt}</option>
                      ))}
                    </select>
                    {errors.permissiontype && (
                      <p className="text-xs text-red-500 mt-0.5">{errors.permissiontype}</p>
                    )}
                  </div>

                  {/* 4. Permission Date */}
<div className="flex flex-col">
  <label className="text-xs font-medium text-gray-600 mb-1">
    Permission Date <span className="text-red-500">*</span>
  </label>
  <input
    type="date"
    name="permissiondate"
    value={formData.permissiondate}
    onChange={handleChange}
    disabled={loading}
    className={`h-7 text-xs px-3 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white
      ${errors.permissiondate ? 'border-red-500' : 'border-gray-300'}`}
  />
  {errors.permissiondate && (
    <p className="text-xs text-red-500 mt-0.5">{errors.permissiondate}</p>
  )}
</div>

                  {/* ── Row 2: Permission Time · Issued Time · Mobile No · Permission By ── */}

                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Permission Time <span className="text-red-500">*</span>
                    </label>
                    <Textinput
                      type="time"
                      name="permissiontime"
                      value={formData.permissiontime}
                      onChange={handleChange}
                      error={errors.permissiontime}
                      disabled={loading}
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Issued Time
                    </label>
                    <Textinput
                      type="time"
                      name="issuedtime"
                      value={formData.issuedtime}
                      onChange={handleChange}
                      disabled={loading}
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Mobile No <span className="text-red-500">*</span>
                    </label>
                    <Textinput
                      name="mobileno"
                      value={formData.mobileno}
                      onChange={handleChange}
                      placeholder="Enter mobile number"
                      error={errors.mobileno}
                      disabled={loading}
                    />
                  </div>

                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Permission By (Staff)
                    </label>
                    <select
                      name="permissionbystaffid"
                      value={formData.permissionbystaffid}
                      onChange={handleChange}
                      disabled={loading}
                      className={selectClass('permissionbystaffid')}
                    >
                      <option value="">-- Select Staff --</option>
                      {staffList.map((staff) => (
                        <option key={staff.id} value={staff.id}>
                          {staff.employeeName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* ── Row 3: Collected By · Relation (text) · Document (select) · Reason ── */}

                  {/* 5. Collected By */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Collected By
                    </label>
                    <Textinput
                      name="collectedby"
                      value={formData.collectedby}
                      onChange={handleChange}
                      placeholder="Name of person collecting"
                      disabled={loading}
                    />
                  </div>

                  {/* 6. Relation — changed to free-text input */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Relation
                    </label>
                    <Textinput
                      name="relation"
                      value={formData.relation}
                      onChange={handleChange}
                      placeholder="e.g. Father, Mother, Guardian"
                      disabled={loading}
                    />
                  </div>

                  {/* 7. ID Proof — file upload (image / PDF / doc) */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      ID Proof
                    </label>

                    {/* Hidden native file input */}
                    <input
                      ref={idProofInputRef}
                      type="file"
                      accept={ACCEPTED_FILE_TYPES}
                      className="hidden"
                      onChange={handleIdProofChange}
                      disabled={loading}
                    />

                    {idProofFile ? (
                      /* ── Preview card ── */
                      <div className="border border-gray-300 rounded p-2 flex items-center gap-2 bg-gray-50">
                        {idProofFile.previewUrl ? (
                          /* Image preview */
                          <img
                            src={idProofFile.previewUrl}
                            alt="ID proof"
                            className="h-10 w-10 object-cover rounded border border-gray-200 shrink-0 cursor-pointer"
                            onClick={() => window.open(idProofFile.previewUrl, '_blank')}
                          />
                        ) : (
                          /* Non-image file icon */
                          <div className="h-10 w-10 flex items-center justify-center rounded border border-gray-200 bg-white shrink-0 text-gray-400 text-xl">
                            📄
                          </div>
                        )}

                        <span
                          className="text-xs text-gray-700 truncate flex-1"
                          title={idProofFile.name}
                        >
                          {idProofFile.name}
                        </span>

                        <div className="flex gap-1 shrink-0">
                          {/* Re-choose */}
                          <button
                            type="button"
                            onClick={() => idProofInputRef.current?.click()}
                            disabled={loading}
                            title="Change file"
                            className="text-xs px-1.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 transition"
                          >
                            ✎
                          </button>
                          {/* Remove */}
                          <button
                            type="button"
                            onClick={handleRemoveIdProof}
                            disabled={loading}
                            title="Remove file"
                            className="text-xs px-1.5 py-1 rounded border border-red-300 bg-white hover:bg-red-50 text-red-500 transition"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* ── Upload button (no file chosen) ── */
                      <button
                        type="button"
                        onClick={() => idProofInputRef.current?.click()}
                        disabled={loading}
                        className="w-full border border-dashed border-gray-300 rounded px-3 py-2 text-xs text-gray-500 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition flex items-center justify-center gap-1.5 bg-white"
                      >
                        <span className="text-base leading-none">📎</span>
                        Choose File (Image / PDF / Doc)
                      </button>
                    )}
                  </div>

                  {/* 8. Reason */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Reason <span className="text-red-500">*</span>
                    </label>
                    <Textinput
                      name="reason"
                      value={formData.reason}
                      onChange={handleChange}
                      placeholder="e.g. Medical appointment"
                      error={errors.reason}
                      disabled={loading}
                    />
                  </div>

                  {/* ── Row 4: Narration (full width) ── */}

                  <div className="flex flex-col md:col-span-4">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Narration
                    </label>
                    <Textarea
                      name="narration"
                      value={formData.narration}
                      onChange={handleChange}
                      placeholder="Enter any additional narration or notes"
                      rows={3}
                      disabled={loading}
                    />
                  </div>

                  {/* Status */}
                  <div className="flex items-center gap-2 md:col-span-4">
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
                    <label htmlFor="status" className="text-xs font-medium text-gray-600 cursor-pointer">
                      Active
                    </label>
                  </div>

                </div>
              </div>

            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default StudentPermissionForm