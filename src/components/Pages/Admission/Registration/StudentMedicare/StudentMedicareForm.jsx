import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import Textinput from '../../../../Common/LayOut/Textinput'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { FaSave, FaTimes } from 'react-icons/fa'
import { fetchAccYears } from '../../../../../redux/slice/accYearSlice'
import StudentSelectionModal from '../StudentPermission/StudentSelectionModal'

const BRANCH_ID = 1
const ACCEPTED_FILE_TYPES = 'image/*,.pdf,.doc,.docx'

const initialFormData = {
  Admno:           '',  
  AccYear:         '',
  Doctor:          '',
  Hospital:        '',
  Prescription:    '',
  Date:            '',
  Medicine:        '',
  ConsultationFee: '',
  MedicineAmount:  '',
  Report:          '',   // holds existing filename from DB (string)
  Status:          true,
}

const StudentMedicareForm = () => {
 const params = useParams()
 const location        = useLocation()
const medicareId =
  params.medicareId ||
  params.id ||
  location.state?.medicareData?.MId ||
  null
  const navigate        = useNavigate()
  const { t }           = useTranslation()
  const dispatch        = useDispatch()
  const firstFieldRef   = useRef(null)

  const { menus = [], medicareData } = location.state || {}

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const accYearsData = useSelector((state) => state.accYear?.accYears || [])
  const activeYear   = accYearsData.find((i) => i.status === true)

  const studentsApp = apps.find((app) => app.url === 'students/dashboard')
  const appMenus    = studentsApp?.menus || menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('studentmedicare')

  const mode       = medicareId && medicareId !== 'undefined' ? 'edit' : 'add'
const isEditMode = mode === 'edit'
  const pageTitle  = isEditMode ? 'Edit Student Medicare' : 'Add Student Medicare'

  const [formData, setFormData]     = useState(initialFormData)
  const [loading, setLoading]       = useState(false)
  const [isSaving, setIsSaving]     = useState(false)
  const [errors, setErrors]         = useState({})

  // reportFile holds a NEWLY selected file object { file, previewUrl, name }
  // formData.Report holds the EXISTING filename string from the DB
  const [reportFile, setReportFile] = useState(null)
  const reportInputRef              = useRef(null)

  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  /* ================= HELPERS ================= */

  const mapToForm = (data) => ({
    Admno:           data.Admno           ?? data.admno           ?? '',
    AccYear:         data.AccYear         ?? data.accyear         ?? '',
    Doctor:          data.Doctor          ?? data.doctor          ?? '',
    Hospital:        data.Hospital        ?? data.hospital        ?? '',
    Prescription:    data.Prescription    ?? data.prescription    ?? '',
    Date:            data.Date            ? data.Date.slice(0, 10)
                   : data.date            ? data.date.slice(0, 10) : '',
    Medicine:        data.Medicine        ?? data.medicine        ?? '',
    ConsultationFee: data.ConsultationFee ?? data.consultationFee ?? '',
    MedicineAmount:  data.MedicineAmount  ?? data.medicineAmount  ?? '',
    Report:          data.Report          ?? data.report          ?? '',   // ← existing filename
    Status:          data.Status === true || data.Status === 1,
  })

  /* ================= LOAD ACC YEARS ================= */

  useEffect(() => {
    dispatch(fetchAccYears(selectedBranchId))
  }, [dispatch, selectedBranchId])

  useEffect(() => {
    if (!isEditMode && activeYear?.AccYear) {
      setFormData((prev) => ({ ...prev, AccYear: activeYear.AccYear }))
    }
  }, [activeYear?.AccYear, isEditMode])

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && medicareId) {
      fetchMedicareData()
    } else if (medicareData) {
      setFormData(mapToForm(medicareData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [medicareId, isEditMode])

  const fetchMedicareData = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/studentmedicare-byid/${medicareId}`)
      const data = res?.data?.data || res?.data
      if (data) setFormData(mapToForm(data))
    } catch (err) {
      console.error('Fetch Medicare ERROR:', err)
      showToast.error('Failed to load medicare data')
      navigate('/students/student-medicare')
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
  }, [formData, reportFile])

  /* ================= FORM HANDLERS ================= */

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleAdmnoKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (!formData.Admno?.trim()) setIsStudentModalOpen(true)
    }
  }

  const handleSelectStudent = (admno) => {
    setFormData((prev) => ({ ...prev, Admno: admno }))
    setIsStudentModalOpen(false)
    if (errors.Admno) setErrors((prev) => ({ ...prev, Admno: '' }))
  }

  /* ── Report file handler ─────────────────────────────────────── */

  const handleReportChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    // revoke old preview url if any
    if (reportFile?.previewUrl) URL.revokeObjectURL(reportFile.previewUrl)

    const isImage    = file.type.startsWith('image/')
    const previewUrl = isImage ? URL.createObjectURL(file) : null
    setReportFile({ file, previewUrl, name: file.name })
    setFormData((prev) => ({ ...prev, Report: file.name }))
  }

  const handleRemoveReport = () => {
    if (reportFile?.previewUrl) URL.revokeObjectURL(reportFile.previewUrl)
    setReportFile(null)
    setFormData((prev) => ({ ...prev, Report: '' }))
    if (reportInputRef.current) reportInputRef.current.value = ''
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    const req       = 'Required'
    if (!formData.Admno?.trim())    newErrors.Admno    = req
    if (!formData.AccYear?.trim())  newErrors.AccYear  = req
    if (!formData.Doctor?.trim())   newErrors.Doctor   = req
    if (!formData.Hospital?.trim()) newErrors.Hospital = req
    if (!formData.Date)             newErrors.Date     = req
    if (!formData.Medicine?.trim()) newErrors.Medicine = req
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

    // Always use multipart/form-data so file binary is sent
    const payload = new FormData()
    payload.append('Admno',           formData.Admno)
    payload.append('AccYear',         formData.AccYear)
    payload.append('Doctor',          formData.Doctor)
    payload.append('Hospital',        formData.Hospital)
    payload.append('Prescription',    formData.Prescription  || '')
    payload.append('Date',            formData.Date)
    payload.append('Medicine',        formData.Medicine)
    payload.append('ConsultationFee', formData.ConsultationFee || '')
    payload.append('MedicineAmount',  formData.MedicineAmount  || '')
    payload.append('branchId',        selectedBranchId)
    payload.append('userId', 'null')  // ✅ add this
    payload.append('Status',          formData.Status ? 1 : 0)

    if (reportFile?.file) {
      // New file selected — send the actual binary
      payload.append('Report', reportFile.file)
    } else if (formData.Report) {
      // No new file — preserve the existing filename
      payload.append('Report', formData.Report)
    }

    if (isEditMode) {
      payload.append('ModifiedUser', String(userId))
    } else {
      payload.append('CreatedUser', String(userId))
    }

    const config = { headers: { 'Content-Type': 'multipart/form-data' } }

    try {
      setIsSaving(true)

      if (isEditMode) {
        // ← medicareId from useParams() — must be the MId value
        await axiosInstance.post(`/update-studentmedicare/${medicareId}`, payload, config)
        showToast.success('Student medicare updated successfully')
      } else {
        await axiosInstance.post('/save-studentmedicare', payload, config)
        showToast.success('Student medicare added successfully')
      }

      navigate('/students/student-medicare', { state: { menus: appMenus } })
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

  /* ================= REPORT UI HELPER ================= */

  // Determines what to show in the report upload area
  // Priority: newly selected file > existing DB filename > empty upload button
  const renderReportField = () => {
    // ── Case 1: user just picked a NEW file this session ──
    if (reportFile) {
      return (
        <div className="border border-gray-300 rounded p-2 flex items-center gap-2 bg-gray-50">
          {reportFile.previewUrl ? (
            <img
              src={reportFile.previewUrl}
              alt="Report preview"
              className="h-10 w-10 object-cover rounded border border-gray-200 shrink-0 cursor-pointer"
              onClick={() => window.open(reportFile.previewUrl, '_blank')}
            />
          ) : (
            <div className="h-10 w-10 flex items-center justify-center rounded border border-gray-200 bg-white shrink-0 text-gray-400 text-xl">
              📄
            </div>
          )}
          <span className="text-xs text-gray-700 truncate flex-1" title={reportFile.name}>
            {reportFile.name}
          </span>
          <div className="flex gap-1 shrink-0">
            <button
              type="button"
              onClick={() => reportInputRef.current?.click()}
              disabled={loading}
              title="Change file"
              className="text-xs px-1.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 transition"
            >
              ✎
            </button>
            <button
              type="button"
              onClick={handleRemoveReport}
              disabled={loading}
              title="Remove file"
              className="text-xs px-1.5 py-1 rounded border border-red-300 bg-white hover:bg-red-50 text-red-500 transition"
            >
              ✕
            </button>
          </div>
        </div>
      )
    }

    // ── Case 2: existing filename loaded from DB (edit mode, no new file yet) ──
    if (formData.Report) {
      const isImage = /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(formData.Report)
      return (
        <div className="border border-gray-300 rounded p-2 flex items-center gap-2 bg-gray-50">
          {isImage ? (
            <div className="h-10 w-10 flex items-center justify-center rounded border border-gray-200 bg-white shrink-0 text-2xl">
              🖼️
            </div>
          ) : (
            <div className="h-10 w-10 flex items-center justify-center rounded border border-gray-200 bg-white shrink-0 text-gray-400 text-xl">
              📄
            </div>
          )}
          <span className="text-xs text-gray-700 truncate flex-1" title={formData.Report}>
            {formData.Report}
          </span>
          <div className="flex gap-1 shrink-0">
            {/* Replace with a new file */}
            <button
              type="button"
              onClick={() => reportInputRef.current?.click()}
              disabled={loading}
              title="Change file"
              className="text-xs px-1.5 py-1 rounded border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 transition"
            >
              ✎
            </button>
            {/* Clear the existing reference */}
            <button
              type="button"
              onClick={handleRemoveReport}
              disabled={loading}
              title="Remove file"
              className="text-xs px-1.5 py-1 rounded border border-red-300 bg-white hover:bg-red-50 text-red-500 transition"
            >
              ✕
            </button>
          </div>
        </div>
      )
    }

    // ── Case 3: no file at all — show upload button ──
    return (
      <button
        type="button"
        onClick={() => reportInputRef.current?.click()}
        disabled={loading}
        className="w-full border border-dashed border-gray-300 rounded px-3 py-2 text-xs text-gray-500 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition flex items-center justify-center gap-1.5 bg-white"
      >
        <span className="text-base leading-none">📎</span>
        Choose File (Image / PDF / Doc)
      </button>
    )
  }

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
            onClick: () => navigate('/students/student-medicare', { state: { menus: appMenus } }),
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

          <div className="flex items-center px-5 py-3 border-b border-gray-200 shrink-0">
            <h2 className="text-sm font-semibold text-gray-800">{pageTitle}</h2>
          </div>

          {loading ? (
            <div className="flex-1 flex justify-center items-center">
              <span className="text-sm text-gray-500">Loading...</span>
            </div>
          ) : (
            <div className="flex-1 overflow-auto px-5 py-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

                {/* ── Row 1: Adm No · Acc Year · Doctor · Hospital ── */}

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Admission No <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-1">
                    <Textinput
                      ref={firstFieldRef}
                      name="Admno"
                      value={formData.Admno}
                      onChange={handleChange}
                      onKeyDown={handleAdmnoKeyDown}
                      placeholder="e.g. A001"
                      error={errors.Admno}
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
                  {errors.Admno && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.Admno}</p>
                  )}
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Academic Year <span className="text-red-500">*</span>
                  </label>
                  <Textinput
                    name="AccYear"
                    value={formData.AccYear}
                    onChange={handleChange}
                    placeholder="e.g. 2025-2026"
                    error={errors.AccYear}
                    disabled={loading}
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Doctor <span className="text-red-500">*</span>
                  </label>
                  <Textinput
                    name="Doctor"
                    value={formData.Doctor}
                    onChange={handleChange}
                    placeholder="e.g. Dr. Rajesh"
                    error={errors.Doctor}
                    disabled={loading}
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Hospital <span className="text-red-500">*</span>
                  </label>
                  <Textinput
                    name="Hospital"
                    value={formData.Hospital}
                    onChange={handleChange}
                    placeholder="e.g. City Hospital"
                    error={errors.Hospital}
                    disabled={loading}
                  />
                </div>

                {/* ── Row 2: Date · Medicine · Consultation Fee · Medicine Amount ── */}

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <input
  type="date"
  name="Date"
  value={formData.Date}
  onChange={handleChange}
  disabled={loading}
  className={`w-full h-7 text-xs px-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
    errors.Date ? 'border-red-500' : 'border-gray-300'
  }`}
/>
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Medicine <span className="text-red-500">*</span>
                  </label>
                  <Textinput
                    name="Medicine"
                    value={formData.Medicine}
                    onChange={handleChange}
                    placeholder="e.g. Paracetamol"
                    error={errors.Medicine}
                    disabled={loading}
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Consultation Fee
                  </label>
                  <Textinput
                    type="number"
                    name="ConsultationFee"
                    value={formData.ConsultationFee}
                    onChange={handleChange}
                    placeholder="e.g. 300"
                    disabled={loading}
                    min="0"
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Medicine Amount
                  </label>
                  <Textinput
                    type="number"
                    name="MedicineAmount"
                    value={formData.MedicineAmount}
                    onChange={handleChange}
                    placeholder="e.g. 150"
                    disabled={loading}
                    min="0"
                  />
                </div>

                {/* ── Row 3: Prescription · Report ── */}

                <div className="flex flex-col md:col-span-2">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Prescription
                  </label>
                  <Textinput
                    name="Prescription"
                    value={formData.Prescription}
                    onChange={handleChange}
                    placeholder="e.g. Paracetamol 500mg – 1 tablet twice a day"
                    disabled={loading}
                  />
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Report
                  </label>
                  {/* Hidden native file input */}
                  <input
                    ref={reportInputRef}
                    type="file"
                    accept={ACCEPTED_FILE_TYPES}
                    className="hidden"
                    onChange={handleReportChange}
                    disabled={loading}
                  />
                  {/* Smart render: new file / existing file / empty */}
                  {renderReportField()}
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
          )}
        </div>
      </div>
    </div>
  )
}

export default StudentMedicareForm