import React, { useState, useEffect, useRef, useCallback } from 'react'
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
import StudentSelectionModal from '../../../Admission/Registration/StudentPermission/StudentSelectionModal'

const BRANCH_ID = 1

const initialFormData = {
  BookReturnNo:  '',
  BookIssueId:   '',
  ReturnDate:    '',
  BookDetailsId: '',
  Admno:         '',
  Status:        true,
}

const LibraryBookReturnStudentsForm = () => {
  const params   = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { t }    = useTranslation()
  const dispatch = useDispatch()

  const returnId =
    params.returnId ||
    params.id      ||
    location.state?.returnData?.BookReturnId ||
    null

  const { menus = [], returnData } = location.state || {}

  const firstFieldRef = useRef(null)

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || 'admin'
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const libraryApp = apps.find((app) => app.nameKey === 'apps.library')
  const appMenus   = libraryApp?.menus || menus || []

  const {
    canAdd, canEdit, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('librarybookreturnstuents')

  const isEditMode =
    location.state?.isEdit === true ||
    (!!returnId && returnId !== 'undefined' && returnId !== 'null')

  const pageTitle = isEditMode
    ? 'Edit Book Return (Students)'
    : 'Add Book Return (Students)'

  const [formData, setFormData] = useState(initialFormData)
  const [loading, setLoading]   = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors]     = useState({})

  // Book Issues dropdown state
  const [bookIssues, setBookIssues]               = useState([])
  const [bookIssuesLoading, setBookIssuesLoading] = useState(false)

  // Student selection modal
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  const getTodayDate = () => new Date().toISOString().split('T')[0]

  /* ================= HELPERS ================= */

  const resolveIssueId = (issue) =>
    issue.BookIssueId  ?? issue.bookIssueId  ??
    issue.IssueId      ?? issue.issueId      ??
    issue.id           ?? null

  const resolveIssueLabel = (issue, id) => {
    const issueNo = issue.IssueNo ?? issue.issueNo ?? ''
    const admno   = issue.Admno   ?? issue.admno   ?? ''
    if (issueNo && admno) return `${issueNo} — ${admno}`
    if (issueNo)          return issueNo
    if (admno)            return admno
    return id ? `Issue #${id}` : '(unknown)'
  }

  const mapToForm = (data) => ({
    BookReturnNo:  data.BookReturnNo  ?? data.bookReturnNo  ?? '',
    BookIssueId:   data.BookIssueId   ?? data.bookIssueId   ?? '',
    ReturnDate:    data.ReturnDate
      ? data.ReturnDate.slice(0, 10)
      : data.returnDate
      ? data.returnDate.slice(0, 10)
      : '',
    BookDetailsId: data.BookDetailsId ?? data.bookDetailsId ?? '',
    Admno:         data.Admno         ?? data.admno         ?? '',
    Status:        data.Status === true || data.Status === 1,
  })

  /* ================= LOAD BOOK ISSUES ================= */

  const fetchBookIssues = useCallback(async () => {
    try {
      setBookIssuesLoading(true)
      const res = await axiosInstance.post('/librarybookissuestudents', {
        branchId: String(selectedBranchId),
        userId:   String(userId),
      })
      const raw = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data) ? res.data : []
      if (raw.length > 0) console.log('[book issues] sample record:', raw[0])
      setBookIssues(raw)
    } catch (err) {
      console.error('Fetch book issues failed:', err)
    } finally {
      setBookIssuesLoading(false)
    }
  }, [selectedBranchId, userId])

  useEffect(() => { fetchBookIssues() }, [fetchBookIssues])

  /* ================= DEFAULT DATES (ADD MODE) ================= */

  useEffect(() => {
    if (!isEditMode) {
      const today = getTodayDate()
      setFormData((prev) => ({
        ...prev,
        ReturnDate: prev.ReturnDate || today,
      }))
    }
  }, [isEditMode])

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && returnId) {
      fetchReturnData()
    } else if (returnData) {
      setFormData(mapToForm(returnData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [returnId, isEditMode])

  const fetchReturnData = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/get-libraryBookReturnStudents-byId/${returnId}`)
      const data = res?.data?.data || res?.data
      if (data) {
        console.log('[edit] return record:', data)
        setFormData(mapToForm(data))
      }
    } catch (err) {
      console.error('Fetch Return ERROR:', err)
      showToast.error('Failed to load return data')
      navigate('/library/book-return-students')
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
  }, [formData])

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

  /* ================= AUTO-FILL Admno & BookDetailsId from selected Issue (ADD only) ================= */

  useEffect(() => {
    if (isEditMode) return  // never overwrite in edit mode
    if (!formData.BookIssueId) return
    const selected = bookIssues.find(
      (i) => String(resolveIssueId(i)) === String(formData.BookIssueId)
    )
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        Admno:         selected.Admno         ?? selected.admno         ?? prev.Admno,
        BookDetailsId: selected.BookDetailsId ?? selected.bookDetailsId ?? prev.BookDetailsId,
      }))
    }
  }, [formData.BookIssueId, bookIssues, isEditMode])

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    const req       = 'Required'
    if (!formData.BookReturnNo?.trim()) newErrors.BookReturnNo = req
    if (!formData.BookIssueId)          newErrors.BookIssueId  = req
    if (!formData.ReturnDate)           newErrors.ReturnDate   = req
    if (!formData.Admno?.trim())        newErrors.Admno        = req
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

    const bookIssueIdNum = parseInt(formData.BookIssueId, 10)
    if (isNaN(bookIssueIdNum)) {
      showToast.error('Invalid Book Issue selection — please reselect.')
      return
    }

    const payload = {
      BookReturnNo:  formData.BookReturnNo,
      BookIssueId:   bookIssueIdNum,
      ReturnDate:    formData.ReturnDate,
      BookDetailsId: formData.BookDetailsId
        ? parseInt(formData.BookDetailsId, 10)
        : null,
      Admno:    formData.Admno,
      Status:   formData.Status,
      branchId: selectedBranchId,
      ...(isEditMode
        ? { ModifiedUser: String(userId) }
        : { CreatedUser:  String(userId) }),
    }

    try {
      setIsSaving(true)
      if (isEditMode) {
        await axiosInstance.post(
          `/update-libraryBookReturnStudents/${returnId}`,
          payload
        )
        showToast.success('Book return updated successfully')
      } else {
        await axiosInstance.post('/save-libraryBookReturnStudents', payload)
        showToast.success('Book return added successfully')
      }
      navigate('/library/book-return-students', { state: { menus: appMenus } })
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
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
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
        pageTitle="Library"
        subTitle={pageTitle}
        actionButtons={[
          {
            label:    'Close',
            onClick:  () =>
              navigate('/library/book-return-students', { state: { menus: appMenus } }),
            icon:     <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...((isEditMode ? canEdit : canAdd) ? [{
            label: isSaving
              ? isEditMode ? 'Updating...' : 'Saving...'
              : isEditMode ? 'Update'      : 'Save',
            onClick:  handleSave,
            icon:     <FaSave size={14} />,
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

                {/* ── Return No ── */}
                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Return No <span className="text-red-500">*</span>
                  </label>
                  <Textinput
                    ref={firstFieldRef}
                    name="BookReturnNo"
                    value={formData.BookReturnNo}
                    onChange={handleChange}
                    placeholder="e.g. BR001"
                    error={errors.BookReturnNo}
                    disabled={loading}
                  />
                </div>

                {/* ── Book Issue (dropdown) ── */}
                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Book Issue <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="BookIssueId"
                    value={formData.BookIssueId}
                    onChange={handleChange}
                    disabled={loading || bookIssuesLoading}
                    className={selectClass('BookIssueId')}
                  >
                    <option value="">
                      {bookIssuesLoading ? 'Loading issues...' : '— Select Issue —'}
                    </option>
                    {bookIssues.map((issue) => {
                      const issueId    = resolveIssueId(issue)
                      const issueLabel = resolveIssueLabel(issue, issueId)
                      if (issueId === null) return null
                      return (
                        <option key={issueId} value={issueId}>
                          {issueLabel}
                        </option>
                      )
                    })}
                  </select>
                  {errors.BookIssueId && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.BookIssueId}</p>
                  )}
                </div>

                {/* ── Adm No with student search button ── */}
                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Admission No <span className="text-red-500">*</span>
                  </label>
                  <div className="flex gap-1">
                    <Textinput
                      name="Admno"
                      value={formData.Admno}
                      onChange={handleChange}
                      onKeyDown={handleAdmnoKeyDown}
                      placeholder="e.g. ADM1001"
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

                {/* ── Return Date ── */}
                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Return Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="ReturnDate"
                    value={formData.ReturnDate}
                    onChange={handleChange}
                    disabled={loading}
                    className={`w-full h-7 text-xs px-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                      errors.ReturnDate ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.ReturnDate && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.ReturnDate}</p>
                  )}
                </div>

                {/* ── Status ── */}
                <div className="flex items-center gap-2 md:col-span-4 mt-2">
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
                  <label
                    htmlFor="status"
                    className="text-xs font-medium text-gray-600 cursor-pointer"
                  >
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

export default LibraryBookReturnStudentsForm