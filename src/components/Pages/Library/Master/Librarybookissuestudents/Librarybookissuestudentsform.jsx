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
  IssueNo:       '',
  AccYear:       '',
  IssueDate:     '',
  ReturnDate:    '',
  BookDetailsId: '',
  Admno:         '',
  Status:        true,
}

const LibraryBookIssueStudentsForm = () => {
  const params   = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { t }    = useTranslation()
  const dispatch = useDispatch()

  /* ================= DETECT EDIT MODE (BULLETPROOF) ================= */

  // Grab first non-empty route param value (regardless of its name)
  const routeParamValue = Object.values(params).find(
    (v) => v && v !== 'undefined' && v !== 'null'
  )

  const issueId =
    routeParamValue ||
    location.state?.issueData?.BookIssueId ||
    location.state?.issueData?.IssueId ||
    location.state?.issueData?.IssueID   ||
    location.state?.issueData?.id ||
    null

  const isEditMode =
  location.state?.isEdit === true ||
  (!!issueId && issueId !== 'undefined' && issueId !== 'null')
  const mode      = isEditMode ? 'edit' : 'add'
  const pageTitle = isEditMode ? 'Edit Book Issue' : 'Add Book Issue'

  // 🔍 DEBUG — check browser console
  console.log('🔍 FORM MODE:', {
    pathname: location.pathname,
    params,
    issueId,
    isEditMode,
  })

  const { menus = [], issueData } = location.state || {}

  const firstFieldRef = useRef(null)

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || 'admin'
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const accYearsData = useSelector((state) => state.accYear?.accYears || [])
  const activeYear   = accYearsData.find((i) => i.status === true)
  const getTodayDate = () => new Date().toISOString().split('T')[0]

  const libraryApp = apps.find((app) => app.nameKey === 'apps.library')
  const appMenus   = libraryApp?.menus || menus || []

  const {
    canAdd, canEdit, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('librarybookissuestudents')

  const [formData, setFormData]     = useState(initialFormData)
  const [loading, setLoading]       = useState(false)
  const [isSaving, setIsSaving]     = useState(false)
  const [errors, setErrors]         = useState({})

  const [books, setBooks]               = useState([])
  const [booksLoading, setBooksLoading] = useState(false)

  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  /* ================= HELPERS ================= */

  const mapToForm = (data) => ({
    IssueNo:       data.IssueNo       ?? data.issueNo       ?? '',
    AccYear:       data.AccYear       ?? data.accYear        ?? '',
    IssueDate:     data.IssueDate     ? data.IssueDate.slice(0, 10)
                 : data.issueDate     ? data.issueDate.slice(0, 10)  : '',
    ReturnDate:    data.ReturnDate    ? data.ReturnDate.slice(0, 10)
                 : data.returnDate    ? data.returnDate.slice(0, 10) : '',
    BookDetailsId: data.BookDetailsId ?? data.bookDetailsId  ?? '',
    Admno:         data.Admno         ?? data.admno          ?? '',
    Status:        data.Status === true || data.Status === 1,
  })

  /* ================= LOAD ACC YEARS ================= */

  useEffect(() => {
    dispatch(fetchAccYears(selectedBranchId))
  }, [dispatch, selectedBranchId])

  useEffect(() => {
    if (!isEditMode && activeYear?.AccYear) {
      const today = getTodayDate()
      setFormData((prev) => ({
        ...prev,
        AccYear:    activeYear.AccYear,
        IssueDate:  today,
        ReturnDate: today,
      }))
    }
  }, [activeYear?.AccYear, isEditMode])

  /* ================= LOAD BOOKS ================= */

  const fetchBooks = useCallback(async () => {
    try {
      setBooksLoading(true)
      const res = await axiosInstance.post('/librarybooks', {
        branchId: String(selectedBranchId),
        userId:   String(userId),
      })
      const data = Array.isArray(res.data?.books)
  ? res.data.books
  : Array.isArray(res.data?.data)
    ? res.data.data
    : Array.isArray(res.data)
      ? res.data
      : []
      setBooks(data)
    } catch (err) {
      console.error('Fetch books failed:', err)
    } finally {
      setBooksLoading(false)
    }
  }, [selectedBranchId, userId])

  useEffect(() => {
    fetchBooks()
  }, [fetchBooks])

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && issueId) {
      if (issueData) setFormData(mapToForm(issueData))
      fetchIssueData()
    } else if (issueData) {
      setFormData(mapToForm(issueData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issueId, isEditMode])

  const fetchIssueData = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/get-librarybookissuestudents-byId/${issueId}`)
      const data = res?.data?.data || res?.data
      if (data) setFormData(mapToForm(data))
    } catch (err) {
      console.error('Fetch Issue ERROR:', err)
      showToast.error('Failed to load issue data')
      navigate('/library/book-issue-students')
    } finally {
      setLoading(false)
    }
  }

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

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    const req       = 'Required'
    if (!formData.IssueNo?.trim())   newErrors.IssueNo       = req
    if (!formData.AccYear?.trim())   newErrors.AccYear       = req
    if (!formData.Admno?.trim())     newErrors.Admno         = req
    if (!formData.BookDetailsId)     newErrors.BookDetailsId = req
    if (!formData.IssueDate)         newErrors.IssueDate     = req
    if (!formData.ReturnDate)        newErrors.ReturnDate    = req
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE / UPDATE ================= */

  const handleSave = useCallback(async () => {
    if (isSaving) return
    if (!validateForm()) {
      showToast.error('Please fill all required fields')
      return
    }

    const payload = {
      IssueNo:       formData.IssueNo,
      AccYear:       formData.AccYear,
      IssueDate:     formData.IssueDate,
      ReturnDate:    formData.ReturnDate,
      BookDetailsId: formData.BookDetailsId || null,
      Admno:         formData.Admno,
      Status:        formData.Status,
      branchId:      selectedBranchId,
      ...(isEditMode
        ? { ModifiedUser: String(userId) }
        : { CreatedUser:  String(userId) }),
    }

    try {
      setIsSaving(true)

      if (issueId) {
  // Guard: issueId present → always update, never save
  console.log('📤 UPDATE →', `/update-librarybookissuestudents/${issueId}`)
  await axiosInstance.post(
    `/update-librarybookissuestudents/${issueId}`,
    payload
  )
  showToast.success('Book issue updated successfully')
} else if (!isEditMode) {
  console.log('📤 SAVE →', '/save-librarybookissuestudents')
  await axiosInstance.post('/save-librarybookissuestudents', payload)
  showToast.success('Book issue added successfully')
} else {
  // Safety net: edit mode flagged but issueId missing — abort
  console.error('❌ Edit mode but issueId is missing. Aborting.')
  showToast.error('Cannot update: Issue ID is missing.')
  return
}

      navigate('/library/book-issue-students', { state: { menus: appMenus } })
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(err?.response?.data?.message || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }, [
    isSaving, formData, isEditMode, issueId,
    selectedBranchId, userId, appMenus, navigate,
  ])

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
  }, [handleSave])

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
            onClick:  () => navigate('/library/book-issue-students', { state: { menus: appMenus } }),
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

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Issue No <span className="text-red-500">*</span>
                  </label>
                  <Textinput
                    ref={firstFieldRef}
                    name="IssueNo"
                    value={formData.IssueNo}
                    onChange={handleChange}
                    placeholder="e.g. IS001"
                    error={errors.IssueNo}
                    disabled={loading || isEditMode}
                  />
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

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Book <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="BookDetailsId"
                    value={formData.BookDetailsId}
                    onChange={handleChange}
                    disabled={loading || booksLoading}
                    className={selectClass('BookDetailsId')}
                  >
                    <option value="">
                      {booksLoading ? 'Loading books...' : '— Select Book —'}
                    </option>
                    {books.map((book) => (
                      <option
                        key={book.BookId || book.id}
                        value={book.BookId || book.id}
                      >
                        {book.BookTitle || book.BookCode || `Book #${book.BookId}`}
                      </option>
                    ))}
                  </select>
                  {errors.BookDetailsId && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.BookDetailsId}</p>
                  )}
                </div>

                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Issue Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    name="IssueDate"
                    value={formData.IssueDate}
                    onChange={handleChange}
                    disabled={loading}
                    className={`w-full h-7 text-xs px-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                      errors.IssueDate ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.IssueDate && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.IssueDate}</p>
                  )}
                </div>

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
                    min={formData.IssueDate || undefined}
                    className={`w-full h-7 text-xs px-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                      errors.ReturnDate ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {errors.ReturnDate && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.ReturnDate}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 md:col-span-2 mt-4">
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

export default LibraryBookIssueStudentsForm