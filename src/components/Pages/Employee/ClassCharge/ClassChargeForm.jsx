import React, { useEffect, useState, useRef, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { FaSave, FaTimes, FaPlus } from 'react-icons/fa'
import Navbar from '../../../Common/Navbar'
import SearchableSelect from '../../../Common/Dropdown'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import Loading from '../../../Common/Loading'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'


const DEFAULT_DETAIL_ROWS = Array(4)
  .fill(null)
  .map(() => ({
    StandardId: '',
    DivisionId: '',
    SubjectId: '',
    Status: true,
  }))

const ClassChargeForm = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id
  const { t } = useTranslation()

  // Redux State
  const userId = useSelector((state) => state.auth.userData?.id);
      const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const userEmployeeId = useSelector(
    (state) => state.auth?.userData?.employeeId
  )
  const isEmployee = userEmployeeId != null
  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('classCharge')

  // Std-Div data fetched on login, used to restrict options for employees
  const stdDivData = useMemo(() => {
    try {
      const raw = localStorage.getItem('stdDivData')
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : (parsed?.data || [])
    } catch {
      return []
    }
  }, [])

  // Menu Configuration — adjust app URL as needed

  // Menu Configuration — adjust app URL as needed
  const chargeApp = apps.find((app) => app.url === '/master')
  const menus = chargeApp?.menus || []

  /* ================= STATE ================= */
  const [isSaving, setIsSaving] = useState(false)
  const [pageLoading, setPageLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const remarkRef = useRef(null)

  const [academicYears, setAcademicYears] = useState([])
  const [standards, setStandards] = useState([])
  const [divisions, setDivisions] = useState([])
  const [employees, setEmployees] = useState([])
  const [subjects, setSubjects] = useState([])

  const [formData, setFormData] = useState({
    AccYear: '',
    EmployeeId: '',
    StandardId: '',
    DivisionId: '',
    Remark: '',
    Status: true,
  })

  const [classChargeDetails, setClassChargeDetails] = useState(DEFAULT_DETAIL_ROWS)
  const [showIncompleteConfirm, setShowIncompleteConfirm] = useState(false)
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false)

  const handleCancel = () => navigate('/admission/registration/class-charge')

  /* ================= AUTO-SET EMPLOYEE FOR LOGGED-IN EMPLOYEE ================= */

  useEffect(() => {
    if (isEmployee && userEmployeeId && !isEdit) {
      setFormData((prev) => ({ ...prev, EmployeeId: userEmployeeId }))
    }
  }, [isEmployee, userEmployeeId, isEdit])

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
    if (!branchId) return
    try {
      setPageLoading(true)
      const [yearRes, stdRes, divRes, empRes, subRes] = await Promise.all([
        axiosInstance.post('/accyears', {branchId: branchId,userId: null,}),
        axiosInstance.post('/standards', {branchId: branchId,userId: null,}),
        axiosInstance.post('/divisions', {branchId: branchId,userId: null,}),
        axiosInstance.post('/employees', {branchId: branchId,userId: null,}),
        axiosInstance.post('/subjects', {branchId: branchId,userId: null,}),
      ])
      // console.log(yearRes,stdRes,divRes,empRes,subRes);
      
     
      

      const safe = (r) => {
        const d = r?.data?.data || r?.data || []
        return Array.isArray(d) ? d : []
      }

      const years = safe(yearRes)
      setAcademicYears(years)
      setStandards(safe(stdRes))
      setDivisions(safe(divRes))
      setEmployees(safe(empRes))
      setSubjects(safe(subRes))

      // Auto-select active academic year (add only)
      if (!isEdit && years.length > 0) {
        const activeYear =
          years.find(
            (y) =>
              y.status === true || y.status === 1 || y.isActive === true
          ) || years[0]
        setFormData((prev) => ({ ...prev, AccYear: activeYear.AccYear }))
      }

      if (isEmployee && userEmployeeId && !isEdit) {
        setFormData((prev) => ({ ...prev, EmployeeId: userEmployeeId }))
      }
    } catch (err) {
      console.error('Dropdown fetch error:', err?.response?.data || err)
      showToast.error('Failed to load dropdown options')
    } finally {
      setPageLoading(false)
    }
  }

  /* ================= FETCH FOR EDIT ================= */

  const fetchClassChargeById = async () => {
    if (!id) return
    try {
      setPageLoading(true)
      const res = await axiosInstance.get(`/classcharge-byid/${id}`)
      const data = res?.data
      const masterData = data?.master
      const detailsData = data?.details

      const fetchedEmployeeId =
        masterData._originalEmployeeId ?? masterData.EmployeeId ?? ''

      if (
        isEmployee &&
        String(fetchedEmployeeId) !== String(userEmployeeId)
      ) {
        showToast.error('You can only edit your own class charge records')
        navigate('/admission/registration/class-charge')
        return
      }

      setFormData({
        AccYear:
          masterData._originalAccYear ?? masterData.AccYear ?? '',
        EmployeeId: isEmployee ? userEmployeeId : fetchedEmployeeId,
        StandardId:
          masterData._originalStandardId ?? masterData.StandardId ?? '',
        DivisionId:
          masterData._originalDivisionId ?? masterData.DivisionId ?? '',
        Remark: masterData.Remark || '',
        Status: masterData.Status === true || masterData.Status === 1,
      })

      setClassChargeDetails(
        Array.isArray(detailsData)
          ? detailsData.map((d) => ({
              StandardId: d.StandardId ?? '',
              DivisionId: d.DivisionId ?? '',
              SubjectId: d.SubjectId ?? d.id ?? '',
              Status: d.Status ?? true,
            }))
          : []
      )
    } catch (err) {
      console.error('Fetch by ID ERROR:', err?.response?.data || err)
      showToast.error('Failed to load class charge details')
    } finally {
      setPageLoading(false)
    }
  }

  useEffect(() => {
    if (branchId) fetchDropdowns()
  }, [branchId])

  /* ================= AUTO FOCUS ================= */

  useEffect(() => {
    if (!pageLoading) {
      const timer = setTimeout(() => remarkRef.current?.focus(), 300)
      return () => clearTimeout(timer)
    }
  }, [pageLoading])

  /* ================= MATCH ACCYEAR ID IN EDIT ================= */

  useEffect(() => {
    if (
      isEdit &&
      academicYears.length > 0 &&
      formData.AccYear &&
      typeof formData.AccYear === 'string'
    ) {
      const matchedYear = academicYears.find(
        (a) => a.AccYear === formData.AccYear
      )
      if (matchedYear && matchedYear.AccYear) {
        setFormData((prev) => ({ ...prev, AccYear: matchedYear.AccYear }))
      }
    }
  }, [academicYears, isEdit])

  useEffect(() => {
    if (isEdit) {
      fetchClassChargeById()
    } else {
      setFormData({
        AccYear: '',
        EmployeeId: isEmployee ? userEmployeeId : '',
        StandardId: '',
        DivisionId: '',
        Remark: '',
        Status: true,
      })
      setClassChargeDetails(DEFAULT_DETAIL_ROWS)
    }
  }, [id, isEmployee, userEmployeeId])

  /* ================= HANDLERS ================= */

  const handleChange = (key, value) => {
    if (key === 'EmployeeId' && isEmployee) return
    setFormData((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const addDetailRow = () =>
    setClassChargeDetails((prev) => [
      ...prev,
      { StandardId: '', DivisionId: '', SubjectId: '', Status: true },
    ])

  const removeDetailRow = (index) =>
    setClassChargeDetails((prev) => prev.filter((_, i) => i !== index))

 const updateDetailRow = (index, key, value) => {
    const updatedRow = { ...classChargeDetails[index], [key]: value }

    setClassChargeDetails((prev) =>
      prev.map((row, i) => (i === index ? updatedRow : row))
    )

    const dupKey = `detail_duplicate_${index}`

    if (
      updatedRow.StandardId &&
      updatedRow.DivisionId &&
      updatedRow.SubjectId &&
      isDuplicateDetail(index, updatedRow)
    ) {
      setErrors((prev) => ({
        ...prev,
        [dupKey]: (() => {
        const dupIndex = classChargeDetails.findIndex((row, i) => {
          if (i === index) return false
          return (
            String(row.StandardId) === String(updatedRow.StandardId) &&
            String(row.DivisionId) === String(updatedRow.DivisionId) &&
            String(row.SubjectId) === String(updatedRow.SubjectId) &&
            row.StandardId !== '' &&
            row.DivisionId !== '' &&
            row.SubjectId !== ''
          )
        })
        return `Already same data exists in SL No. ${dupIndex + 1}`
      })(),
      }))
    } else {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[dupKey]
        return next
      })
    }
  }

  /* ================= VALIDATION ================= */

const validateForm = () => {
    const newErrors = {}
    if (!formData.AccYear) newErrors.AccYear = 'Academic Year required'
    if (!formData.EmployeeId) newErrors.EmployeeId = 'Employee required'
    // if (!formData.StandardId) newErrors.StandardId = 'Standard required'
    // if (!formData.DivisionId) newErrors.DivisionId = 'Division required'

    classChargeDetails.forEach((d, i) => {
      // if (!d.StandardId)
      //   newErrors[`detail_standard_${i}`] = 'Standard required'
      // if (!d.DivisionId)
      //   newErrors[`detail_division_${i}`] = 'Division required'
      if (!d.SubjectId)
        newErrors[`detail_subject_${i}`] = 'Subject required'

      // ✅ Duplicate check
      const isDup = classChargeDetails.some((other, j) => {
        if (j === i) return false
        return (
          String(other.StandardId) === String(d.StandardId) &&
          String(other.DivisionId) === String(d.DivisionId) &&
          String(other.SubjectId) === String(d.SubjectId) &&
          d.StandardId !== '' &&
          d.DivisionId !== '' &&
          d.SubjectId !== ''
        )
      })
      if (isDup) {
        const dupIndex = classChargeDetails.findIndex((other, j) => {
          if (j === i) return false
          return (
            String(other.StandardId) === String(d.StandardId) &&
            String(other.DivisionId) === String(d.DivisionId) &&
            String(other.SubjectId) === String(d.SubjectId) &&
            d.StandardId !== '' &&
            d.DivisionId !== '' &&
            d.SubjectId !== ''
          )
        })
        newErrors[`detail_duplicate_${i}`] =
          `Already same data exists in SL No. ${dupIndex + 1}`
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

 const handleSave = async (skipIncompleteCheck = false) => {
  if (isSaving) return

  // Validate master form fields first (this also sets duplicate errors)
  if (!validateForm()) {
    // Check if any duplicate errors exist → show duplicate modal
    const newErrors = {}
    classChargeDetails.forEach((d, i) => {
      const isDup = classChargeDetails.some((other, j) => {
        if (j === i) return false
        return (
          String(other.StandardId) === String(d.StandardId) &&
          String(other.DivisionId) === String(d.DivisionId) &&
          String(other.SubjectId) === String(d.SubjectId) &&
          d.StandardId !== '' &&
          d.DivisionId !== '' &&
          d.SubjectId !== ''
        )
      })
      if (isDup) newErrors[`detail_duplicate_${i}`] = true
    })

    const hasDuplicateErrors = Object.keys(newErrors).length > 0
    if (hasDuplicateErrors) {
      setShowDuplicateConfirm(true)
    }
    return
  }

   const hasDuplicates = classChargeDetails.some((d, i) =>
    classChargeDetails.some(
      (other, j) =>
        j !== i &&
        String(other.StandardId) === String(d.StandardId) &&
        String(other.DivisionId) === String(d.DivisionId) &&
        String(other.SubjectId) === String(d.SubjectId) &&
        d.StandardId !== '' &&
        d.DivisionId !== '' &&
        d.SubjectId !== ''
    )
  )
  if (hasDuplicates) {
    setShowDuplicateConfirm(true)
    return
  } 

    // Check for missing master Standard/Division OR incomplete detail rows
    if (!skipIncompleteCheck) {
      const masterIncomplete = !formData.StandardId || !formData.DivisionId
      const hasIncompleteRows = classChargeDetails.some(
        (d) => d.SubjectId && (!d.StandardId || !d.DivisionId)
      )
      if (masterIncomplete || hasIncompleteRows) {
        setShowIncompleteConfirm(true)
        return
      }
    }

    if (!branchId) {
      showToast.error('Branch ID is required')
      return
    }
    if (!userId) {
      showToast.error('User session expired. Please login again.')
      return
    }

    try {
      setIsSaving(true)

      const requestBody = {
        AccYear: formData.AccYear,
        EmployeeId: formData.EmployeeId,
        StandardId: formData.StandardId,
        DivisionId: formData.DivisionId,
        Remark: formData.Remark,
        Status: formData.Status,
        branchId: branchId,
        ClassChargeDetails: classChargeDetails.map((d) => ({
          StandardId: d.StandardId,
          DivisionId: d.DivisionId,
          SubjectId: d.SubjectId,
          Status: d.Status,
        })),
        ...(isEdit
          ? { ModifiedUser: userId }
          : { CreatedUser: userId }),
      }
console.log(requestBody);

      if (isEdit) {
        await axiosInstance.post(`/update-classcharge/${id}`, requestBody)
      } else {
        await axiosInstance.post('/save-classcharge', requestBody)
      }

      showToast.success(
        isEdit
          ? 'ClassCharge Updated Successfully'
          : 'ClassCharge Added Successfully'
      )
      navigate('/admission/registration/class-charge')
    } catch (err) {
      console.error('Save ERROR:', err?.response?.data || err)
      showToast.error(err?.response?.data?.message || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= HELPERS ================= */

  const getEmployeeDisplayName = () => {
    if (!formData.EmployeeId) return 'Select Employee'
    const emp = employees.find(
      (e) =>
        String(e.EmployeeId || e.employeeId || e.id) ===
        String(formData.EmployeeId)
    )
    return emp?.employeeName || emp?.EmployeeName || 'Loading...'
  }

  const getStandardOptions = () =>
    standards.map((s) => ({
      value: s.StandardId,
      label: s.Standard || s.StandardName || '',
    }))

  const getDivisionOptions = () =>
    divisions.map((d) => ({
      value: d.DivisionId,
      label: d.Division || d.DivisionName || '',
    }))

  const getSubjectOptions = () =>
    subjects.map((s) => ({
      value: s.SubjectId || s.id,
      label: s.SubjectName || s.Subject || '',
    }))

    const isDuplicateDetail = (index, updatedRow) => {
    return classChargeDetails.some((row, i) => {
      if (i === index) return false
      return (
        String(row.StandardId) === String(updatedRow.StandardId) &&
        String(row.DivisionId) === String(updatedRow.DivisionId) &&
        String(row.SubjectId) === String(updatedRow.SubjectId) &&
        row.StandardId !== '' &&
        row.DivisionId !== '' &&
        row.SubjectId !== ''
      )
    })
  }

  const getEmployeeOptions = () =>
    employees.map((emp) => ({
      value: emp.EmployeeId || emp.employeeId || emp.id,
      label: emp.employeeName || emp.EmployeeName || emp.name || '',
    }))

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
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.employees') || 'Master'}
        subTitle={isEdit ? 'Edit Class Charge' : 'Add Class Charge'}
        actionButtons={[
          {
            label: t('common.actions.cancel') || 'Cancel',
            icon: <FaTimes size={12} />,
            variant: 'secondary',
            onClick: handleCancel,
          },
          ...( (isEdit ? canEdit : canAdd) ? [{
  label: isSaving
    ? (t('common.saving') || 'Saving') + '...'
    : isEdit
    ? t('common.actions.update') || 'Update'
    : t('common.actions.save') || 'Save',
  icon: <FaSave size={12} />,
  variant: 'primary',
  onClick: () => handleSave(),
}] : []),
        ]}
      />

      {/* ── FORM CARD ── */}
      <div className="relative h-screen overflow-auto">
        {pageLoading && <Loading />}

        <div className="mx-auto px-4 py-3">
          <div className="max-w-5xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="px-6 py-5">
             {/* ── TWO COLUMN LAYOUT ── */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-4">
  
  {/* ── LEFT COLUMN ── */}
  <div className="space-y-4">
    {/* Academic Year */}
    <div className="grid grid-cols-[130px_1fr] items-center gap-3">
      <label className="text-sm font-medium text-gray-700">
        Academic Year <span className="text-red-500">*</span>
      </label>
      <div>
        <SearchableSelect
          value={formData.AccYear}
          placeholder="Select Academic Year"
          options={academicYears.map((y) => ({ value: y.AccYear, label: y.AccYear }))}
          onChange={(val) => handleChange('AccYear', val)}
          disabled={true}
        />
        {errors.AccYear && <p className="text-xs text-red-500 mt-1">{errors.AccYear}</p>}
      </div>
    </div>

    {/* Standard */}
    <div className="grid grid-cols-[130px_1fr] items-center gap-3">
      <label className="text-sm font-medium text-gray-700">
        Class
      </label>
      <div>
        <SearchableSelect
          value={formData.StandardId}
          placeholder="Select Class"
          options={getStandardOptions()}
          onChange={(val) => handleChange('StandardId', val)}
        />
        {errors.StandardId && <p className="text-xs text-red-500 mt-1">{errors.StandardId}</p>}
      </div>
    </div>

    {/* Remark */}
    <div className="grid grid-cols-[130px_1fr] items-center gap-3">
      <label className="text-sm font-medium text-gray-700">Remark</label>
      <TextInput
        ref={remarkRef}
        value={formData.Remark}
        onChange={(e) => handleChange('Remark', e.target.value)}
        placeholder="Enter remark"
      />
    </div>
  </div>

  {/* ── RIGHT COLUMN ── */}
  <div className="space-y-4">
    {/* Class Teacher */}
    <div className="grid grid-cols-[130px_1fr] items-center gap-3">
      <label className="text-sm font-medium text-gray-700">
        Class Teacher <span className="text-red-500">*</span>
      </label>
      <div>
        {isEmployee ? (
          <div className="w-full px-3 py-1.5 bg-gray-100 border border-gray-300 rounded-md text-sm text-gray-700 cursor-not-allowed flex items-center justify-between">
            <span>{getEmployeeDisplayName()}</span>
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        ) : (
          <SearchableSelect
            value={formData.EmployeeId}
            placeholder="Select Staff"
            options={getEmployeeOptions()}
            onChange={(val) => handleChange('EmployeeId', val)}
          />
        )}
        {errors.EmployeeId && <p className="text-xs text-red-500 mt-1">{errors.EmployeeId}</p>}
      </div>
    </div>

    {/* Division */}
    <div className="grid grid-cols-[130px_1fr] items-center gap-3">
      <label className="text-sm font-medium text-gray-700">
        Division
      </label>
      <div>
        <SearchableSelect
          value={formData.DivisionId}
          placeholder="Select Division"
          options={getDivisionOptions()}
          onChange={(val) => handleChange('DivisionId', val)}
        />
        {errors.DivisionId && <p className="text-xs text-red-500 mt-1">{errors.DivisionId}</p>}
      </div>
    </div>

    {/* Status */}
    <div className="grid grid-cols-[130px_1fr] items-center gap-3">
      <label className="text-sm font-medium text-gray-700">Status</label>
      <SearchableSelect
        value={formData.Status ? 'true' : 'false'}
        placeholder="Select Status"
        options={[
          { value: 'true', label: 'Active' },
          { value: 'false', label: 'Inactive' },
        ]}
        onChange={(val) => handleChange('Status', val === 'true')}
      />
    </div>
  </div>

</div>

              {/* ── CLASS CHARGE DETAILS TABLE ── */}
              <div className="mt-6 pt-4 border-t border-gray-100">
                <div className="flex justify-between items-center mb-3">
                  <label className="text-sm font-medium text-gray-700">
                    Class Charge Details
                  </label>
                  <button
                    type="button"
                    onClick={addDetailRow}
                    className="flex items-center gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded transition"
                  >
                    <FaPlus size={9} /> Add Row
                  </button>
                </div>

                {classChargeDetails.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-6">
                    No rows added. Click &quot;Add Row&quot; to begin.
                  </p>
                ) : (
                  <div className="border border-gray-200 rounded-md overflow-visible">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-200">
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-10">
                            SL
                          </th>
                           <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">
                            class
                          </th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">
                            Division
                          </th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500">
                            Subject <span className="text-red-500">*</span>
                          </th>
                          <th className="text-left px-3 py-2 text-xs font-medium text-gray-500 w-28">
                            Status
                          </th>
                          <th className="px-3 py-2 w-10"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {classChargeDetails.map((detail, index) => (
                          <tr
                            key={index}
                            className="border-b border-gray-100 hover:bg-gray-50"
                          >
                            {/* # */}
                            <td className="px-3 py-2 text-xs text-gray-400">
                              {index + 1}
                            </td>

                            {/* Standard */}
                            <td className="px-3 py-2">
                              <SearchableSelect
                                value={detail.StandardId}
                                placeholder="Select class"
                                options={getStandardOptions()}
                                onChange={(val) =>
                                  updateDetailRow(index, 'StandardId', val)
                                }
                              />
                              {/* {errors[`detail_standard_${index}`] && (
                                <p className="text-red-500 text-xs mt-0.5">
                                  {errors[`detail_standard_${index}`]}
                                </p>
                              )} */}
                            </td>

                            {/* Division */}
                            <td className="px-3 py-2">
                              <SearchableSelect
                                value={detail.DivisionId}
                                placeholder="Select Division"
                                options={getDivisionOptions()}
                                onChange={(val) =>
                                  updateDetailRow(index, 'DivisionId', val)
                                }
                              />
                              {/* {errors[`detail_division_${index}`] && (
                                <p className="text-red-500 text-xs mt-0.5">
                                  {errors[`detail_division_${index}`]}
                                </p>
                              )} */}
                            </td>

                            {/* Subject */}
                            <td className="px-3 py-2">
                              <SearchableSelect
                                value={detail.SubjectId}
                                placeholder="Select Subject"
                                options={getSubjectOptions()}
                                onChange={(val) =>
                                  updateDetailRow(index, 'SubjectId', val)
                                }
                              />
                              {errors[`detail_subject_${index}`] && (
                                <p className="text-red-500 text-xs mt-0.5">
                                  {errors[`detail_subject_${index}`]}
                                </p>
                              )}
                              {/* ✅ ADD THIS */}
                              {errors[`detail_duplicate_${index}`] && (
                                <p className="text-red-500 text-xs mt-0.5 font-medium">
                                  ⚠ {errors[`detail_duplicate_${index}`]}
                                </p>
                              )}
                            </td>

                            {/* Status */}
                            <td className="px-3 py-2">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={detail.Status}
                                  onChange={(e) =>
                                    updateDetailRow(
                                      index,
                                      'Status',
                                      e.target.checked
                                    )
                                  }
                                  className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-xs text-gray-600">
                                  Active
                                </span>
                              </label>
                            </td>

                            {/* Remove */}
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => removeDetailRow(index)}
                                className="text-gray-400 hover:text-red-500 transition-colors"
                                title="Remove row"
                              >
                                <svg
                                  className="w-3.5 h-3.5"
                                  fill="currentColor"
                                  viewBox="0 0 20 20"
                                >
                                  <path
                                    fillRule="evenodd"
                                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

{/* ── DUPLICATE ROWS CONFIRMATION MODAL ── */}
      {showDuplicateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-sm mx-4 p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-red-100 flex items-center justify-center">
                <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-1">
                  Duplicate Entries Found
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  One or more rows have the same Standard, Division, and Subject combination. 
                  Please remove duplicates before saving.
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowDuplicateConfirm(false)}
                className="px-4 py-1.5 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded transition"
              >
                OK, Fix it
              </button>
            </div>
          </div>
        </div>
      )}

 {/* ── INCOMPLETE ROWS CONFIRMATION MODAL ── */}
      {showIncompleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-xl border border-gray-200 w-full max-w-sm mx-4 p-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="flex-shrink-0 w-9 h-9 rounded-full bg-yellow-100 flex items-center justify-center">
                <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-800 mb-1">
                  Incomplete Rows Detected
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Some detail rows have a Subject selected but are missing Standard or Division.
                  Do you want to save anyway?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowIncompleteConfirm(false)}
                className="px-4 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowIncompleteConfirm(false)
                  handleSave(true)
                }}
                className="px-4 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded transition"
              >
                Save Anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default ClassChargeForm