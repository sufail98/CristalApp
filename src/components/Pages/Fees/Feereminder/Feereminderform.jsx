import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import { FaSave, FaTimes } from 'react-icons/fa'
import StudentSelectionModal from '../../Admission/Registration/StudentPermission/StudentSelectionModal'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import RightPanel from '../FeeCollection/RightPanel'

const BRANCH_ID = 1


const initialForm = {
  accyear: '',
  admno: '',
  reminderhead: '',
  notes: '',
  status: true,
}

const FeeReminderForm = () => {
  const params   = useParams()
  const navigate = useNavigate()
  const location = useLocation()


  const recordId =
    params.recordId ||
    params.id       ||
    location.state?.recordData?.id ||
    location.state?.recordData?.Id ||
    null

    const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('feeReminder')

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const stateData = location.state || {}

const feesApp = apps.find((app) => app.url === '/fees')

const menus = stateData.menus || feesApp?.menus || []

const recordData = stateData.recordData || null

const appMenus = menus

  const isEditMode = !!(recordId && recordId !== 'undefined')
  const isViewMode = location.pathname?.includes('/view/')
  const pageTitle  = isViewMode
    ? 'View Fee Reminder'
    : isEditMode
    ? 'Edit Fee Reminder'
    : 'Add Fee Reminder'

    if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) return <NoAccess message={message.view} />

if (!isEditMode && !canAdd) return <NoAccess message={message.add} />

if (isEditMode && !canEdit) return <NoAccess message={message.edit} />

  const [form, setForm]       = useState(initialForm)
  const [errors, setErrors]   = useState({})
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)
  const [studentData, setStudentData] = useState(null)
  const [isLoadingStudent, setIsLoadingStudent] = useState(false)

  const [academicYears, setAcademicYears] = useState([])

const fetchAcademicYears = async () => {
  try {
    const res = await axiosInstance.post(`/accyears`, {
      branchId: selectedBranchId,
      userId: null,
    })
    const years = res?.data?.data || res?.data || []
    const safeYears = Array.isArray(years) ? years : []
    setAcademicYears(safeYears)
    if (!isEditMode && !recordData) {
      const activeYear = safeYears.find((y) => y.status === true) || safeYears[0]
      if (activeYear) setForm((prev) => ({ ...prev, accyear: activeYear.AccYear }))
    }
  } catch (err) {
    console.error('Fetch academic years failed:', err)
  }
}


  const firstFieldRef = useRef(null)

  /* ================= MAP API → STATE ================= */

  const mapToState = (data) => {
    setForm({
      accyear:      data.accyear      || data.AccYear      || CURRENT_YEAR,
      admno:        data.admno        || data.AdmNo        || data.Admno        || '',
      reminderhead: data.reminderhead || data.ReminderHead || '',
      notes:        data.notes        || data.Notes        || '',
      status:       data.status === true || data.status === 1,
    })
  }

  /* ================= FETCH ================= */

 useEffect(() => {
  fetchAcademicYears()   // ✅ add this line
  if (isEditMode && recordId) {
    fetchRecord()
  } else if (recordData) {
    mapToState(recordData)
  } else {
    setTimeout(() => firstFieldRef.current?.focus(), 100)
  }
}, [recordId, isEditMode])

  const fetchRecord = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/student-fee-remainders/get-by-id/${recordId}`)
      const data = res?.data?.data || res?.data
      if (data) mapToState(data)
    } catch (err) {
      console.error('Fetch Fee Reminder ERROR:', err)
      showToast.error('Failed to load fee reminder')
      navigate('/fees/fee-reminder')
    } finally {
      setLoading(false)
    }
  }

  /* ================= KEYBOARD SHORTCUT ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (!isViewMode) handleSave()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [form])

  /* ================= HANDLERS ================= */

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    const newValue = type === 'checkbox' ? checked : value
    setForm((prev) => ({ ...prev, [name]: newValue }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleSelectChange = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  /* ================= FETCH STUDENT BY ADMNO ================= */
  const fetchStudentByAdmno = async (admno) => {
    setIsLoadingStudent(true)
    try {
      const res = await axiosInstance.post(`student-details-compained`, {
        acc_year: form.accyear || '',
        adm_no: admno,
        userId: null,
      })
      const responseData = res.data
      if (responseData && responseData.student_profile && responseData.student_profile.length > 0) {
        setStudentData(responseData.student_profile[0])
      } else {
        showToast.error('Student not found')
        setStudentData(null)
      }
    } catch (err) {
      console.error('Fetch student details failed:', err)
      showToast.error('Failed to load student details')
      setStudentData(null)
    } finally {
      setIsLoadingStudent(false)
    }
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    let valid = true

    if (!form.accyear?.trim())      { newErrors.accyear      = 'Academic Year is required'; valid = false }
    if (!form.admno?.trim())        { newErrors.admno        = 'Admission No is required';  valid = false }
    if (!form.reminderhead?.trim()) { newErrors.reminderhead = 'Reminder Head is required'; valid = false }

    setErrors(newErrors)
    return valid
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || isViewMode) return
    if (!validateForm()) {
      showToast.error('Please fill all required fields')
      return
    }

    try {
      setIsSaving(true)

      const payload = {
        accyear:      form.accyear.trim(),
        admno:        form.admno.trim(),
        reminderhead: form.reminderhead.trim(),
        notes:        form.notes.trim() || null,
        status:       form.status,
        branchid:     selectedBranchId,
      }

      if (isEditMode) {
        payload.modifieduser = String(userId || 'admin')
        await axiosInstance.post(`/student-fee-remainders/update/${recordId}`, payload)
      } else {
        payload.createduser = String(userId || 'admin')
        await axiosInstance.post('/student-fee-remainders/store', payload)
      }

      showToast.success(
        isEditMode
          ? 'Fee reminder updated successfully'
          : 'Fee reminder added successfully'
      )
      navigate('/fees/fee-reminder', { state: { menus: appMenus } })
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(err?.response?.data?.message || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= RENDER ================= */

  return (
    <div className="flex flex-col h-screen overflow-hidden">

      {/* Student Selection Modal */}
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          setForm((prev) => ({ ...prev, admno }))
          setIsStudentModalOpen(false)
          setErrors((prev) => ({ ...prev, admno: '' }))
          fetchStudentByAdmno(admno)
        }}
        branchId={selectedBranchId}
      />

      {/* Navbar */}
      <Navbar
        menus={appMenus}
        pageTitle="Fees"
        subTitle={pageTitle}
        actionButtons={[
          {
            label: 'Close',
            onClick: () => navigate('/fees/fee-reminder', { state: { menus: appMenus } }),
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...(!isViewMode
  ? [
      {
        label: isSaving
          ? isEditMode ? 'Updating...' : 'Saving...'
          : isEditMode ? 'Update' : 'Save',
        onClick: handleSave,
        icon: <FaSave size={14} />,
        disabled: isSaving || loading || (isEditMode ? !canEdit : !canAdd),
      },
    ]
  : []),
        ]}
      />

      {/* Page body */}
      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-3 flex-1 overflow-hidden">
          {/* Left Panel - 60% */}
          <div className="lg:col-span-6 flex flex-col bg-white rounded shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex-1 flex justify-center items-center">
                <span className="text-sm text-gray-500">Loading...</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <div className="max-w-3xl space-y-3">

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Acc Year <span className="text-red-500">*</span></label>
    <div className="w-1/2">
      <select name="accyear" value={form.accyear} onChange={handleChange} disabled={true} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.accyear ? 'border-red-400' : 'border-gray-300'}`}>
        <option value="">Select Academic Year</option>
        {academicYears.map((yr) => (<option key={yr.AccYear} value={yr.AccYear}>{yr.AccYear}</option>))}
      </select>
    </div>
  </div>
  {errors.accyear && <p className="text-xs text-red-500">{errors.accyear}</p>}

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Admission No <span className="text-red-500">*</span></label>
    <div className="w-1/2 flex gap-1">
      <TextInput ref={firstFieldRef} name="admno" value={form.admno} onChange={handleChange} placeholder="e.g. A001" error={errors.admno} disabled={isViewMode || loading} className="flex-1" style={{ color: '#1e3a5f', fontWeight: 'bold', fontSize: '22px' }} />
      {!isViewMode && (
        <button type="button" onClick={() => setIsStudentModalOpen(true)} disabled={loading} className="px-2.5 py-1.5 text-xs rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-600 disabled:opacity-50 transition shrink-0" title="Browse students">🔍</button>
      )}
    </div>
  </div>
  {errors.admno && <p className="text-xs text-red-500">{errors.admno}</p>}

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Reminder Head <span className="text-red-500">*</span></label>
    <div className="w-3/4">
      <TextInput name="reminderhead" value={form.reminderhead} onChange={handleChange} placeholder="e.g. Fee Pending" error={errors.reminderhead} disabled={isViewMode || loading} />
    </div>
  </div>
  {errors.reminderhead && <p className="text-xs text-red-500">{errors.reminderhead}</p>}

  <div className="grid grid-cols-[150px_1fr] items-start gap-0">
    <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>Notes</label>
    <div className="w-3/4">
      <textarea name="notes" value={form.notes} onChange={handleChange} placeholder="e.g. Pay before 10th" disabled={isViewMode || loading} rows={4} className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none disabled:bg-gray-50 disabled:text-gray-500" />
    </div>
  </div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Status</label>
    <label className="flex items-center gap-2 cursor-pointer w-fit">
      <input type="checkbox" name="status" checked={form.status} onChange={handleChange} disabled={isViewMode || loading} className="w-4 h-4 accent-blue-600 cursor-pointer disabled:cursor-not-allowed" />
      <span className="text-sm text-gray-700 font-medium select-none">Active</span>
    </label>
  </div>

</div>
              </div>
            )}
          </div>

          {/* Right Panel - 40% */}
          <div className="lg:col-span-4">
            <RightPanel studentData={studentData} isLoadingStudent={isLoadingStudent} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default FeeReminderForm