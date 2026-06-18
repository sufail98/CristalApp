import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import Textinput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { FaSave, FaTimes } from 'react-icons/fa'

const BRANCH_ID = 1

const initialFormData = {
  BookReturnNo:  '',
  BookIssueId:   '',
  ReturnDate:    '',
  BookDetailsId: '',
  EmployeeId:    '',
  Status:        true,
}

const LibraryBookReturnStaffForm = () => {
  const params   = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  /* ================= DETECT EDIT MODE ================= */

  const routeParamValue = Object.values(params).find(
    (v) => v && v !== 'undefined' && v !== 'null'
  )

  const returnId =
    routeParamValue ||
    location.state?.returnData?.BookReturnId ||
    location.state?.returnData?.id ||
    null

  const isEditMode =
    location.state?.isEdit === true ||
    (!!returnId && returnId !== 'undefined' && returnId !== 'null')

  const pageTitle = isEditMode
    ? 'Edit Book Return (Staff)'
    : 'Add Book Return (Staff)'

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
  } = usePermission('librarybookreturnstaff')

  const [formData, setFormData] = useState(initialFormData)
  const [loading, setLoading]   = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors]     = useState({})

  // Book Issues (staff) dropdown
  const [bookIssues, setBookIssues]               = useState([])
  const [bookIssuesLoading, setBookIssuesLoading] = useState(false)

  // Employees dropdown
  const [employees, setEmployees]               = useState([])
  const [employeesLoading, setEmployeesLoading] = useState(false)

  const getTodayDate = () => new Date().toISOString().split('T')[0]

  /* ================= HELPERS ================= */

  const resolveIssueId = (issue) =>
    issue.BookIssueId ?? issue.bookIssueId ??
    issue.IssueId     ?? issue.issueId     ??
    issue.id          ?? null

  const resolveIssueLabel = (issue, id) => {
    const issueNo = issue.IssueNo ?? issue.issueNo ?? ''
    const empId   = issue.EmployeeId ?? issue.employeeId ?? ''
    if (issueNo && empId) return `${issueNo} — Emp #${empId}`
    if (issueNo)          return issueNo
    return id ? `Issue #${id}` : '(unknown)'
  }

  const resolveEmployeeId = (emp) =>
    emp.EmployeeId ?? emp.employeeId ?? emp.EmpId ?? emp.id ?? null

  const resolveEmployeeName = (emp, id) =>
    emp.EmployeeName ?? emp.employeeName ?? emp.Name ?? emp.name ??
    (id ? `Employee #${id}` : '(unknown)')

  const mapToForm = (data) => ({
    BookReturnNo:  data.BookReturnNo  ?? data.bookReturnNo  ?? '',
    BookIssueId:   data.BookIssueId   ?? data.bookIssueId   ?? '',
    ReturnDate:    data.ReturnDate
      ? data.ReturnDate.slice(0, 10)
      : data.returnDate
      ? data.returnDate.slice(0, 10)
      : '',
    BookDetailsId: data.BookDetailsId ?? data.bookDetailsId ?? '',
    EmployeeId:    data.EmployeeId    ?? data.employeeId    ?? '',
    Status:        data.Status === true || data.Status === 1,
  })

  /* ================= LOAD BOOK ISSUES (STAFF) ================= */

  const fetchBookIssues = useCallback(async () => {
    try {
      setBookIssuesLoading(true)
      const res = await axiosInstance.post('/librarybookissuestaffs', {
        branchId: String(selectedBranchId),
        userId:   String(userId),
      })
      const raw = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data) ? res.data : []
      if (raw.length > 0) console.log('[staff issues] sample record:', raw[0])
      setBookIssues(raw)
    } catch (err) {
      console.error('Fetch staff issues failed:', err)
    } finally {
      setBookIssuesLoading(false)
    }
  }, [selectedBranchId, userId])

  useEffect(() => { fetchBookIssues() }, [fetchBookIssues])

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

  /* ================= DEFAULT DATES (ADD MODE) ================= */

  useEffect(() => {
    if (!isEditMode) {
      setFormData((prev) => ({
        ...prev,
        ReturnDate: prev.ReturnDate || getTodayDate(),
      }))
    }
  }, [isEditMode])

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && returnId) {
      if (returnData) setFormData(mapToForm(returnData))
      fetchReturnData()
    } else if (returnData) {
      setFormData(mapToForm(returnData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnId, isEditMode])

  const fetchReturnData = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/get-librarybookreturnstaff-byId/${returnId}`)
      const data = res?.data?.data || res?.data
      if (data) {
        console.log('[edit] staff return record:', data)
        setFormData(mapToForm(data))
      }
    } catch (err) {
      console.error('Fetch Return ERROR:', err)
      showToast.error('Failed to load return data')
      navigate('/library/book-return-staff')
    } finally {
      setLoading(false)
    }
  }

  /* ================= AUTO-FILL EmployeeId & BookDetailsId (ADD only) ================= */

  useEffect(() => {
    if (isEditMode) return  // never overwrite in edit mode
    if (!formData.BookIssueId) return
    const selected = bookIssues.find(
      (i) => String(resolveIssueId(i)) === String(formData.BookIssueId)
    )
    if (selected) {
      setFormData((prev) => ({
        ...prev,
        EmployeeId:    selected.EmployeeId    ?? selected.employeeId    ?? prev.EmployeeId,
        BookDetailsId: selected.BookDetailsId ?? selected.bookDetailsId ?? prev.BookDetailsId,
      }))
    }
  }, [formData.BookIssueId, bookIssues, isEditMode])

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
    if (!formData.BookReturnNo?.trim()) newErrors.BookReturnNo = req
    if (!formData.BookIssueId)          newErrors.BookIssueId  = req
    if (!formData.EmployeeId)           newErrors.EmployeeId   = req
    if (!formData.ReturnDate)           newErrors.ReturnDate   = req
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

    const bookIssueIdNum  = parseInt(formData.BookIssueId,  10)
    const employeeIdNum   = parseInt(formData.EmployeeId,   10)

    if (isNaN(bookIssueIdNum)) {
      showToast.error('Invalid Book Issue selection — please reselect.')
      return
    }
    if (isNaN(employeeIdNum)) {
      showToast.error('Invalid Employee selection — please reselect.')
      return
    }

    const payload = {
      BookReturnNo:  formData.BookReturnNo,
      BookIssueId:   bookIssueIdNum,
      ReturnDate:    formData.ReturnDate,
      BookDetailsId: formData.BookDetailsId
        ? parseInt(formData.BookDetailsId, 10)
        : null,
      EmployeeId: employeeIdNum,
      Status:     formData.Status,
      branchId:   selectedBranchId,
      ...(isEditMode
        ? { ModifiedUser: String(userId) }
        : { CreatedUser:  String(userId) }),
    }

    try {
      setIsSaving(true)
      if (returnId) {
        await axiosInstance.post(
          `/update-librarybookreturnstaff/${returnId}`,
          payload
        )
        showToast.success('Book return updated successfully')
      } else if (!isEditMode) {
        await axiosInstance.post('/save-librarybookreturnstaff', payload)
        showToast.success('Book return added successfully')
      } else {
        showToast.error('Cannot update: Return ID is missing.')
        return
      }
      navigate('/library/book-return-staff', { state: { menus: appMenus } })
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
            onClick:  () =>
              navigate('/library/book-return-staff', { state: { menus: appMenus } }),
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

                {/* ── Book Issue Staff (dropdown) ── */}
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

                {/* ── Employee (dropdown) ── */}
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

export default LibraryBookReturnStaffForm