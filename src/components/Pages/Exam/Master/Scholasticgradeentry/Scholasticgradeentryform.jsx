import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import { FaSave, FaTimes, FaPlus, FaTrash } from 'react-icons/fa'
import StudentSelectionModal from '../../../Admission/Registration/StudentPermission/StudentSelectionModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const EMPTY_DETAIL = { Admno: '', Grade: '', Status: true }
const makeDefaultRows = () => Array.from({ length: 4 }, () => ({ ...EMPTY_DETAIL }))

const INITIAL_FORM = {
  AccYear: '',
  ExamScholasticTermId: '',
  ScholasticActivitiesId: '',
  StandardId: '',
  DivisionId: '',
  Date: '',
  Status: true,
}

const ScholasticGradeEntryForm = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const branchId = useSelector((state) => state.auth.userData?.branchId || 1)
  const userId = useSelector((state) => state.auth.userData?.id)

  // ── Standards & Divisions from Redux ──
const { standards: reduxStandards } = useSelector((state) => state.stdDiv)
const standardList = Array.isArray(reduxStandards)
  ? reduxStandards
  : Array.isArray(reduxStandards?.Standard)
  ? reduxStandards.Standard
  : []

  const mode = id ? 'edit' : 'add'
  const editData = location.state?.editData || null

  const examApp = apps.find((app) => app.url === '/exam/dashboard')
  const menus = examApp?.menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('scholasticgradeentry')

  const pageTitle =
    mode === 'add' ? 'Add Scholastic Grade Entry' : 'Edit Scholastic Grade Entry'

  /* ── dropdowns ── */
  const [academicYears, setAcademicYears] = useState([])
  const [scholasticTerms, setScholasticTerms] = useState([])
  const [scholasticActivities, setScholasticActivities] = useState([])
  // const [standards, setStandards] = useState([])
  // const [divisions, setDivisions] = useState([])
const [divisionsLoading] = useState(false)

  /* ── form state ── */
  const [form, setForm] = useState(INITIAL_FORM)
  const [details, setDetails] = useState(makeDefaultRows())
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [loading, setLoading] = useState(false)

  /* ── student modal ── */
  const [studentModalOpen, setStudentModalOpen] = useState(false)
  const [activeDetailIndex, setActiveDetailIndex] = useState(null)

  /* ═══════════════ FETCH DROPDOWNS ═══════════════ */

 const fetchDropdowns = async () => {
  if (!branchId) return;
  try {
    setLoading(true)
    const [yrRes, termRes, actRes] = await Promise.all([
      axiosInstance.post(`/accyears`, { branchId, userId }),
      axiosInstance.post(`/examscholasticterms`, { branchId, userId }),
      axiosInstance.post(`/examscholasticactivities`, { branchId, userId }),
    ])

    const years = Array.isArray(yrRes?.data?.data || yrRes?.data)
      ? (yrRes?.data?.data || yrRes?.data)
      : []
    setAcademicYears(years)

    const terms = Array.isArray(termRes?.data?.data || termRes?.data)
      ? (termRes?.data?.data || termRes?.data)
      : []
    setScholasticTerms(terms)

    const acts = Array.isArray(actRes?.data?.data || actRes?.data)
      ? (actRes?.data?.data || actRes?.data)
      : []
    setScholasticActivities(acts)

    if (mode === 'add') {
      const active =
        years.find((y) => y.status === true || y.Status === true) ||
        years[0]
      if (active) {
        setForm((prev) => ({ ...prev, AccYear: active.AccYear }))
      }
    }
    setLoading(false)
  } catch (err) {
    console.error('Dropdown fetch failed:', err)
    setLoading(false)
  }
}
// const fetchDivisions = useCallback(async (standardId) => {
//   if (!standardId) { setDivisions([]); return }
//   try {
//     setDivisionsLoading(true)
//     const res = await axiosInstance.get(`/divisions/${BRANCH_ID}/${standardId}`)
//     const data = res.data?.data ?? res.data ?? []
//     setDivisions(Array.isArray(data) ? data : [])
//   } catch (err) {
//     console.error('Division fetch failed:', err)
//     try {
//       const res = await axiosInstance.get(`/divisions/${BRANCH_ID}`)
//       const data = res.data?.data ?? res.data ?? []
//       const all = Array.isArray(data) ? data : []
//       const filtered = all.filter(
//         (d) =>
//           String(d.StandardId) === String(standardId) ||
//           String(d.standard_id) === String(standardId)
//       )
//       setDivisions(filtered.length > 0 ? filtered : all)
//     } catch {}
//   } finally {
//     setDivisionsLoading(false)
//   }
// }, [])

  /* ═══════════════ FETCH RECORD (edit) ═══════════════ */

 const mapToState = useCallback((data) => {
  // Support both flat structure and {master, details} structure
  const master = data.master || data
  const detailsList = data.details || master.details

  setForm({
    AccYear: master.AccYear || '',
    ExamScholasticTermId: master.ExamScholasticTermId || '',
    ScholasticActivitiesId: master.ScholasticActivitiesId || '',
    StandardId: master.StandardId || '',
    DivisionId: master.DivisionId || '',
    Date: master.Date ? master.Date.split('T')[0] : '',
    Status: master.Status ?? true,
  })

  // if (master.StandardId) fetchDivisions(master.StandardId)

  if (Array.isArray(detailsList) && detailsList.length > 0) {
    setDetails(
      detailsList.map((d) => ({
        Admno: d.Admno || '',
        Grade: d.Grade || '',
        Status: d.Status ?? true,
      }))
    )
  }
}, [])

  const fetchRecord = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(`/get-examscholasticgradeentry-byid/${id}`, { userId })
      const data = res.data?.data || res.data
      if (data) mapToState(data)
    } catch (err) {
      console.error('Fetch record failed:', err)
      showToast.error('Failed to load record')
      navigate('/exam/master/scholastic-grade-entry')
    } finally {
      setLoading(false)
    }
  }, [id, mapToState, navigate])

  /* ═══════════════ INIT ═══════════════ */

  useEffect(() => {
    if (branchId) fetchDropdowns()
  }, [branchId])

  useEffect(() => {
  if (mode === 'edit') {
    fetchRecord()   // ALWAYS fetch full data
  }
}, [mode])

  /* ═══════════════ HANDLERS ═══════════════ */

  const handleFormChange = (key, value) => {
  setForm((prev) => ({
    ...prev,
    [key]: value,
    ...(key === 'StandardId' ? { DivisionId: '' } : {}),
  }))
  setErrors((prev) => ({ ...prev, [key]: '' }))
  // if (key === 'StandardId') {
  //   setDivisions([])
  //   fetchDivisions(value)
  // }
}

 const handleDetailChange = (index, key, value) => {
  setDetails((prev) =>
    prev.map((row, i) =>
      i === index ? { ...row, [key]: value ?? '' } : row   // ← guard undefined
    )
  )
  setErrors((prev) => ({ ...prev, [`detail_${index}_${key}`]: '' }))
}

  const addDetailRow = () => setDetails((prev) => [...prev, { ...EMPTY_DETAIL }])

  const removeDetailRow = (index) => {
    if (details.length === 1) return
    setDetails((prev) => prev.filter((_, i) => i !== index))
  }

  const openStudentModal = (index) => {
    setActiveDetailIndex(index)
    setStudentModalOpen(true)
  }

  const handleStudentSelect = (admno) => {
  console.log('Selected admno:', admno, 'at index:', activeDetailIndex)
  if (activeDetailIndex !== null && activeDetailIndex !== undefined) {
    setDetails((prev) =>
      prev.map((row, i) =>
        i === activeDetailIndex ? { ...row, Admno: admno } : row
      )
    )
  }
  setStudentModalOpen(false)
  setActiveDetailIndex(null)
}

  /* ═══════════════ FILTERED DIVISIONS ═══════════════ */

  // Try to filter by StandardId; if none match (backend stores all), show all when standard is chosen
//   const filteredDivisions = form.StandardId
//     ? (() => {
//         const filtered = divisions.filter(
//           (d) =>
//             String(d.StandardId) === String(form.StandardId) ||
//             String(d.standard_id) === String(form.StandardId)
//         )
//         return filtered.length > 0 ? filtered : divisions
//       })()
//     : []

// ── Derive divisions from Redux based on selected StandardId ──
const divisions = form.StandardId
  ? (standardList.find((s) => String(s.StandardId) === String(form.StandardId))?.Division || [])
  : []

  /* ═══════════════ VALIDATION ═══════════════ */

  const validate = () => {
  const newErrors = {}

  if (!form.AccYear) newErrors.AccYear = 'Academic Year is required'
  if (!form.ExamScholasticTermId) newErrors.ExamScholasticTermId = 'Scholastic Term is required'
  if (!form.ScholasticActivitiesId) newErrors.ScholasticActivitiesId = 'Scholastic Activity is required'
  if (!form.StandardId) newErrors.StandardId = 'Standard is required'
  if (!form.DivisionId) newErrors.DivisionId = 'Division is required'
  if (!form.Date) newErrors.Date = 'Date is required'

  // ✅ DETAILS VALIDATION (THIS IS THE FIX)
  details.forEach((d, i) => {
    if (!d.Admno || !String(d.Admno).trim()) {
      newErrors[`detail_${i}_Admno`] = 'Admno is required'
    }

    if (!d.Grade || !String(d.Grade).trim()) {
      newErrors[`detail_${i}_Grade`] = 'Grade is required'
    }
  })

  setErrors(newErrors)
  return Object.keys(newErrors).length === 0
}

  /* ═══════════════ SAVE ═══════════════ */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) { showToast.error('Please fill all required fields'); return }

    try {
      setIsSaving(true)
      const payload = {
        AccYear: form.AccYear,
        ExamScholasticTermId: Number(form.ExamScholasticTermId),
        ScholasticActivitiesId: Number(form.ScholasticActivitiesId),
        StandardId: Number(form.StandardId),
        DivisionId: Number(form.DivisionId),
        Date: form.Date,
        Status: form.Status,
        branchId: branchId,
details: details.map((d) => ({
  Admno: String(d.Admno ?? '').trim(),
  Grade: String(d.Grade ?? '').trim(),
  Status: d.Status ?? true,
}))
      }
      console.log('Payload being sent:', JSON.stringify(payload, null, 2))

      if (mode === 'add') {
        payload.CreatedUser = String(userId)
        await axiosInstance.post('/save-examscholasticgradeentry', payload)
        showToast.success('Scholastic Grade Entry added successfully')
      } else {
        payload.ModifiedUser = String(userId)
        await axiosInstance.post(`/update-examscholasticgradeentry/${id}`, payload)
        showToast.success('Scholastic Grade Entry updated successfully')
      }

      navigate('/exam/master/scholastic-grade-entry')
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(err?.response?.data?.message || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ═══════════════ HELPERS ═══════════════ */

  const selectCls = (key) =>
    `w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800
     focus:outline-none focus:ring-1 focus:ring-blue-500
     ${errors[key] ? 'border-red-500' : 'border-gray-300'}`

  const stdLabel  = (s) => s.StandardName  || s.standard_name  || s.Standard ||  ''
  const divLabel  = (d) => d.DivisionName  || d.division_name  || d.Division ||  ''
  const termLabel = (t) => t.ExamScholasticTermName || t.TermName || t.Name || ''
  const actLabel  = (a) => a.ScholasticActivities   || a.ActivityName || a.Name || ''

  /* ═══════════════ RENDER ═══════════════ */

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
        isOpen={studentModalOpen}
        onClose={() => setStudentModalOpen(false)}
        onSelectStudent={handleStudentSelect}
        branchId={branchId}
      />

      <Navbar
        menus={menus}
        pageTitle="Exam"
        subTitle={pageTitle}
        actionButtons={[
          {
            label: 'Close',
            onClick: () => navigate('/exam/master/scholastic-grade-entry'),
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...((mode === 'edit' ? canEdit : canAdd) ? [{
            label: isSaving
              ? mode === 'edit' ? 'Updating...' : 'Saving...'
              : mode === 'edit' ? 'Update' : 'Save',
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
            <div className="flex-1 overflow-auto px-5 py-4 space-y-5">

              {/* ══ HEADER FIELDS ══ */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* Academic Year */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600">
                    Academic Year <span className="text-red-500">*</span>
                  </label>
                  <select value={form.AccYear} onChange={(e) => handleFormChange('AccYear', e.target.value)} className={selectCls('AccYear')}>
                    <option value="">Select</option>
                    {academicYears.map((yr) => (
                      <option key={yr.AccYear} value={yr.AccYear}>{yr.AccYear}</option>
                    ))}
                  </select>
                  {errors.AccYear && <span className="text-xs text-red-500">{errors.AccYear}</span>}
                </div>

                {/* Scholastic Term */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600">
                    Scholastic Term <span className="text-red-500">*</span>
                  </label>
                  <select value={form.ExamScholasticTermId} onChange={(e) => handleFormChange('ExamScholasticTermId', e.target.value)} className={selectCls('ExamScholasticTermId')}>
                    <option value="">Select</option>
                    {scholasticTerms.map((t) => (
                      <option key={t.ExamScholasticTermId} value={t.ExamScholasticTermId}>{termLabel(t)}</option>
                    ))}
                  </select>
                  {errors.ExamScholasticTermId && <span className="text-xs text-red-500">{errors.ExamScholasticTermId}</span>}
                </div>

                {/* Scholastic Activity */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600">
                    Scholastic Activity <span className="text-red-500">*</span>
                  </label>
                  <select value={form.ScholasticActivitiesId} onChange={(e) => handleFormChange('ScholasticActivitiesId', e.target.value)} className={selectCls('ScholasticActivitiesId')}>
                    <option value="">Select</option>
                    {scholasticActivities.map((a) => (
                      <option key={a.ScholasticActivitiesId} value={a.ScholasticActivitiesId}>{actLabel(a)}</option>
                    ))}
                  </select>
                  {errors.ScholasticActivitiesId && <span className="text-xs text-red-500">{errors.ScholasticActivitiesId}</span>}
                </div>

                {/* Standard */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600">
                    Standard <span className="text-red-500">*</span>
                  </label>
                  <select value={form.StandardId} onChange={(e) => handleFormChange('StandardId', e.target.value)} className={selectCls('StandardId')}>
                    <option value="">Select</option>
                    {standardList.map((s) => (
  <option key={s.StandardId} value={s.StandardId}>{stdLabel(s)}</option>
))}
                  </select>
                  {errors.StandardId && <span className="text-xs text-red-500">{errors.StandardId}</span>}
                </div>

                {/* Division */}
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600">
                    Division <span className="text-red-500">*</span>
                  </label>
                  <select value={form.DivisionId} onChange={(e) => handleFormChange('DivisionId', e.target.value)} className={selectCls('DivisionId')}>
                    <option value="">
                      {form.StandardId ? 'Select Division' : 'Select Standard first'}
                    </option>
                   {divisions.map((d) => (
  <option key={d.DivisionId} value={d.DivisionId}>{divLabel(d)}</option>
))}
                  </select>
                  {errors.DivisionId && <span className="text-xs text-red-500">{errors.DivisionId}</span>}
                </div>

                {/* Date */}
                <div className="flex flex-col gap-1">
                  <TextInput
                    label="Date"
                    type="date"
                    value={form.Date}
                    required
                    error={errors.Date}
                    onChange={(e) => handleFormChange('Date', e.target.value)}
                  />
                </div>

                {/* Status */}
                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.Status}
                      onChange={(e) => handleFormChange('Status', e.target.checked)}
                      className="w-4 h-4 accent-blue-600 cursor-pointer"
                    />
                    <span className="text-sm text-gray-700 font-medium select-none">Active</span>
                  </label>
                </div>

              </div>

              {/* ══ DETAILS TABLE ══ */}
              <div className="flex flex-col gap-2">

                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-gray-700">Student Grade Details</h3>
                  <button
                    type="button"
                    onClick={addDetailRow}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded
                               bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                  >
                    <FaPlus size={11} /> Add Row
                  </button>
                </div>

                <div className="border border-gray-200 rounded overflow-x-auto">
                  <table className="min-w-full text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-gray-600 w-10">#</th>
                        <th className="px-3 py-2 text-left font-medium text-gray-600">
                          Admission No <span className="text-red-500">*</span>
                        </th>
                        <th className="px-3 py-2 text-left font-medium text-gray-600 w-32">
                          Grade <span className="text-red-500">*</span>
                        </th>
                        <th className="px-3 py-2 text-left font-medium text-gray-600 w-20">Active</th>
                        <th className="px-3 py-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.map((row, i) => (
                        <tr key={i} className="border-b border-gray-100 last:border-0">

                          <td className="px-3 py-2 text-gray-500">{i + 1}</td>

                          {/* Admno */}
                          <td className="px-3 py-2">
                            <div className="flex gap-1">
                              <input
                                type="text"
                                value={row.Admno}
                                placeholder="e.g. ADM001"
                                onChange={(e) => handleDetailChange(i, 'Admno', e.target.value)}
                                className={`flex-1 border rounded px-2 py-1 text-xs focus:outline-none
                                  focus:ring-1 focus:ring-blue-500
                                  ${errors[`detail_${i}_Admno`] ? 'border-red-500' : 'border-gray-300'}`}
                              />
                              <button
                                type="button"
                                onClick={() => openStudentModal(i)}
                                className="px-2 py-1 rounded border border-gray-300 bg-gray-50
                                           hover:bg-gray-100 text-gray-600 shrink-0"
                                title="Browse students"
                              >
                                🔍
                              </button>
                            </div>
                            {errors[`detail_${i}_Admno`] && (
                              <p className="text-red-500 text-xs mt-0.5">{errors[`detail_${i}_Admno`]}</p>
                            )}
                          </td>

                          {/* Grade */}
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              value={row.Grade}
                              placeholder="e.g. A"
                              onChange={(e) => handleDetailChange(i, 'Grade', e.target.value)}
                              className={`w-full border rounded px-2 py-1 text-xs focus:outline-none
                                focus:ring-1 focus:ring-blue-500
                                ${errors[`detail_${i}_Grade`] ? 'border-red-500' : 'border-gray-300'}`}
                            />
                            {errors[`detail_${i}_Grade`] && (
                              <p className="text-red-500 text-xs mt-0.5">{errors[`detail_${i}_Grade`]}</p>
                            )}
                          </td>

                          {/* Status */}
                          <td className="px-3 py-2">
                            <input
                              type="checkbox"
                              checked={row.Status}
                              onChange={(e) => handleDetailChange(i, 'Status', e.target.checked)}
                              className="w-4 h-4 accent-blue-600 cursor-pointer"
                            />
                          </td>

                          {/* Remove */}
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() => removeDetailRow(i)}
                              disabled={details.length === 1}
                              className="text-red-500 hover:text-red-700 disabled:opacity-30 transition-colors"
                            >
                              <FaTrash size={13} />
                            </button>
                          </td>

                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ScholasticGradeEntryForm