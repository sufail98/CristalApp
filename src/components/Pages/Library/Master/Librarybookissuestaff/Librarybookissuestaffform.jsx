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

const BRANCH_ID = 1

const initialFormData = {
  IssueNo:       '',
  AccYear:       '',
  IssueDate:     '',
  ReturnDate:    '',
  BookDetailsId: '',
  EmployeeId:    '',
  Status:        true,
}

const LibraryBookIssueStaffForm = () => {
  const params   = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { t }    = useTranslation()
  const dispatch = useDispatch()

  const issueId =
    params.issueId ||
    params.id ||
    location.state?.issueData?.IssueId ||
    null

  const { menus = [], issueData } = location.state || {}

  const firstFieldRef = useRef(null)

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || 'admin'
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const accYearsData = useSelector((state) => state.accYear?.accYears || [])
  const accYearsLoading = useSelector((state) => state.accYear?.loading || false)

  // Find the active year — used only for defaulting in add mode
  const activeYear = accYearsData.find(
    (i) => i.status === true || i.Status === true || i.IsActive === true
  )

  const getTodayDate = () => new Date().toISOString().split('T')[0]

  const libraryApp = apps.find((app) => app.nameKey === 'apps.library')
  const appMenus   = libraryApp?.menus || menus || []

  const {
    canAdd, canEdit, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('librarybookissuestaff')

  const isEditMode =
  location.state?.isEdit === true ||
  (!!issueId && issueId !== 'undefined' && issueId !== 'null')
const pageTitle  = isEditMode ? 'Edit Book Issue (Staff)' : 'Add Book Issue (Staff)'

  const [formData, setFormData] = useState(initialFormData)
  const [loading, setLoading]   = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors]     = useState({})

  // Book dropdown state
  const [books, setBooks]               = useState([])
  const [booksLoading, setBooksLoading] = useState(false)

  // Employee dropdown state
  const [employees, setEmployees]               = useState([])
  const [employeesLoading, setEmployeesLoading] = useState(false)

  /* ================= HELPERS ================= */

  const resolveEmployeeId = (emp) =>
    emp.EmployeeId ?? emp.employeeId ?? emp.EmpId ?? emp.emp_id ?? emp.id ?? null

  const resolveEmployeeName = (emp, id) =>
    emp.EmployeeName ?? emp.employeeName ?? emp.Name ?? emp.name ??
    (id ? `Employee #${id}` : '(unknown)')

  const resolveBookId = (book) =>
    book.BookDetailsId ?? book.bookDetailsId ?? book.BookId ?? book.bookId ?? book.id ?? null

  const resolveBookName = (book, id) =>
    book.BookTitle ?? book.bookTitle ?? book.BookCode ?? book.bookCode ??
    (id ? `Book #${id}` : '(unknown)')

  // Resolve AccYear value from API — handles string "2025-26", number 2025, etc.
  const resolveAccYear = (data) =>
    data.AccYear      ??
    data.accYear      ??
    data.academicYear ??
    data.AcademicYear ??
    ''

  const mapToForm = (data) => ({
    IssueNo:       data.IssueNo       ?? data.issueNo       ?? '',
    AccYear:       String(resolveAccYear(data)),
    IssueDate:     data.IssueDate     ? data.IssueDate.slice(0, 10)
                 : data.issueDate     ? data.issueDate.slice(0, 10)  : '',
    ReturnDate:    data.ReturnDate    ? data.ReturnDate.slice(0, 10)
                 : data.returnDate    ? data.returnDate.slice(0, 10) : '',
    BookDetailsId: data.BookDetailsId ?? data.bookDetailsId  ?? '',
    EmployeeId:    data.EmployeeId    ?? data.employeeId     ?? '',
    Status:        data.Status === true || data.Status === 1,
  })

  /* ================= LOAD ACC YEARS ================= */

  useEffect(() => {
    dispatch(fetchAccYears(selectedBranchId))
  }, [dispatch, selectedBranchId])

  // Default AccYear + dates only for ADD mode, and only once accYears are ready
  useEffect(() => {
    if (!isEditMode && activeYear) {
      const yearValue = activeYear.AccYear ?? activeYear.accYear ?? ''
      const today     = getTodayDate()
      setFormData((prev) => ({
        ...prev,
        AccYear:    String(yearValue),
        IssueDate:  prev.IssueDate  || today,
        ReturnDate: prev.ReturnDate || today,
      }))
    }
  }, [activeYear, isEditMode])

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

  useEffect(() => { fetchBooks() }, [fetchBooks])

  /* ================= LOAD EMPLOYEES ================= */

  const fetchEmployees = useCallback(async () => {
    try {
      setEmployeesLoading(true)
      const res = await axiosInstance.post('/employees', {
        branchId: String(selectedBranchId),
        userId:   String(userId),
      })
      const raw = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data) ? res.data : []
      if (raw.length > 0) console.log('[employees] sample record:', raw[0])
      setEmployees(raw)
    } catch (err) {
      console.error('Fetch employees failed:', err)
    } finally {
      setEmployeesLoading(false)
    }
  }, [selectedBranchId, userId])

  useEffect(() => { fetchEmployees() }, [fetchEmployees])

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && issueId) {
      fetchIssueData()
    } else if (issueData) {
      setFormData(mapToForm(issueData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [issueId, isEditMode])

  const fetchIssueData = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/get-librarybookissuestaff-byId/${issueId}`)
      const data = res?.data?.data || res?.data
      if (data) {
        console.log('[edit] issue record:', data) // ← confirm field names
        setFormData(mapToForm(data))
      }
    } catch (err) {
      console.error('Fetch Issue ERROR:', err)
      showToast.error('Failed to load issue data')
      navigate('/library/book-issue-staff')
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

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    const req       = 'Required'
    if (!formData.IssueNo?.trim())   newErrors.IssueNo       = req
    if (!formData.EmployeeId)        newErrors.EmployeeId    = req
    if (!formData.BookDetailsId)     newErrors.BookDetailsId = req
    if (!formData.IssueDate)         newErrors.IssueDate     = req
    if (!formData.ReturnDate)        newErrors.ReturnDate    = req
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

    const employeeIdNum    = parseInt(formData.EmployeeId,    10)
    const bookDetailsIdNum = parseInt(formData.BookDetailsId, 10)

    if (isNaN(employeeIdNum)) {
      showToast.error('Invalid Employee selection — please reselect.')
      return
    }
    if (isNaN(bookDetailsIdNum)) {
      showToast.error('Invalid Book selection — please reselect.')
      return
    }

    const payload = {
      IssueNo:       formData.IssueNo,
      AccYear:       formData.AccYear,
      IssueDate:     formData.IssueDate,
      ReturnDate:    formData.ReturnDate,
      BookDetailsId: bookDetailsIdNum,
      EmployeeId:    employeeIdNum,
      Status:        formData.Status,
      branchId:      selectedBranchId,
      ...(isEditMode
        ? { ModifiedUser: String(userId) }
        : { CreatedUser:  String(userId) }),
    }

    try {
      setIsSaving(true)
      if (isEditMode) {
        await axiosInstance.post(`/update-librarybookissuestaff/${issueId}`, payload)
        showToast.success('Book issue updated successfully')
      } else {
        await axiosInstance.post('/save-librarybookissuestaff', payload)
        showToast.success('Book issue added successfully')
      }
      navigate('/library/book-issue-staff', { state: { menus: appMenus } })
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
      <Navbar
        menus={appMenus}
        pageTitle="Library"
        subTitle={pageTitle}
        actionButtons={[
          {
            label:    'Close',
            onClick:  () => navigate('/library/book-issue-staff', { state: { menus: appMenus } }),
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

                {/* ── Row 1: Issue No · Acc Year · Employee · Book ── */}

                {/* Issue No */}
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
                    disabled={loading}
                  />
                </div>


                {/* Employee */}
                <div className="flex flex-col">
                  <label className="text-xs font-medium text-gray-600 mb-1">
                    Employee <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="EmployeeId"
                    value={formData.EmployeeId}
                    onChange={handleChange}
                    disabled={loading || employeesLoading}
                    className={selectClass('EmployeeId')}
                  >
                    <option value="">
                      {employeesLoading ? 'Loading employees...' : '— Select Employee —'}
                    </option>
                    {employees.map((emp) => {
                      const empId   = resolveEmployeeId(emp)
                      const empName = resolveEmployeeName(emp, empId)
                      if (empId === null) return null
                      return (
                        <option key={empId} value={empId}>
                          {empName}
                        </option>
                      )
                    })}
                  </select>
                  {errors.EmployeeId && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.EmployeeId}</p>
                  )}
                </div>

                {/* Book */}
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
                    {books.map((book) => {
                      const bookId   = resolveBookId(book)
                      const bookName = resolveBookName(book, bookId)
                      if (bookId === null) return null
                      return (
                        <option key={bookId} value={bookId}>
                          {bookName}
                        </option>
                      )
                    })}
                  </select>
                  {errors.BookDetailsId && (
                    <p className="text-xs text-red-500 mt-0.5">{errors.BookDetailsId}</p>
                  )}
                </div>

                {/* ── Row 2: Issue Date · Return Date · Status ── */}

                {/* Issue Date */}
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

                {/* Return Date */}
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

                {/* Status */}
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

export default LibraryBookIssueStaffForm