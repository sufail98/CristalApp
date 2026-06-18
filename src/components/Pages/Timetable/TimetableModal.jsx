// src/components/Pages/Timetable/TimetableModal.jsx
import React, { useEffect, useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useLocation, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../utils/axiosConfig'
import { showToast } from '../../../utils/toast'
import Navbar from '../../Common/Navbar'
import { apps } from '../../../utils/menuData'
import { FaSave, FaTimes } from 'react-icons/fa'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'

const BRANCH_ID = 1
const DEFAULT_PERIODS = 10
const DAY_OPTIONS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']

const initialFormData = {
  AccYear: '',
  StandardId: '',
  DivisionId: '',
  Remark: '',
  Status: true,
}

const TimetableModal = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams()

  const mode = location.state?.mode || (id ? 'edit' : 'add')
  const selectedRow = location.state?.row || null

  const userId = useSelector((state) => state.auth.userData.id)
  const selectedBranchId = useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

// CORRECT — rearrange like this:
const { standards: rawStandards } = useSelector((state) => state.stdDiv)
const standardList = Array.isArray(rawStandards)
  ? rawStandards
  : Array.isArray(rawStandards?.Standard)
  ? rawStandards.Standard
  : []
const standards = standardList.map((s) => ({ StandardId: s.StandardId, Standard: s.Standard }))

const [academicYears, setAcademicYears] = useState([])
const [subjects, setSubjects] = useState([])
const [formData, setFormData] = useState(initialFormData)  // ✅ declared first

// NOW derive divisions after formData is declared:
const divisions = standardList.find(
  (s) => String(s.StandardId) === String(formData.StandardId)
)?.Division || []
  // Flat array: [{ DayName, PeriodNo, SubjectId, Status }]
  const [details, setDetails] = useState([])
  const [periodCount, setPeriodCount] = useState(DEFAULT_PERIODS)
  const [errors, setErrors] = useState({})

  const [isSaving, setIsSaving] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const firstFieldRef = useRef(null)
  const isReadOnly = mode === 'view'

  const masterApp = apps.find((app) => app.url === '/Master' || app.url === '/master')
  const menus = masterApp?.menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('timetable')

  /* ── Grid Helpers ── */

  const getSubjectId = (periodNo, dayName) => {
    const entry = details.find(
      (d) => String(d.PeriodNo) === String(periodNo) && d.DayName === dayName
    )
    return entry?.SubjectId || ''
  }

  const handleGridChange = (periodNo, dayName, subjectId) => {
    setDetails((prev) => {
      const idx = prev.findIndex(
        (d) => String(d.PeriodNo) === String(periodNo) && d.DayName === dayName
      )
      if (idx >= 0) {
        const updated = [...prev]
        updated[idx] = { ...updated[idx], SubjectId: subjectId }
        return updated
      }
      return [
        ...prev,
        { DayName: dayName, PeriodNo: String(periodNo), SubjectId: subjectId, Status: true },
      ]
    })
  }

  /* ── Load Data ── */

  useEffect(() => {
    const loadAll = async () => {
      setIsLoading(true)
      try {
        const [yearRes, subRes] = await Promise.all([
  axiosInstance.post(`/accyears`, { branchId: selectedBranchId, userId }),
  axiosInstance.post(`/subjects`, { branchId: selectedBranchId, userId }),
])

        const years = yearRes?.data?.data || yearRes?.data || []
setAcademicYears(years)

// Auto-select active year only in add mode
if (mode === 'add') {
  const activeYear = years.find(
    (y) => y.IsActive === true || y.IsActive === 1 || y.isActive === true || y.isActive === 1 || y.status === true || y.status === 1
  ) || years[0]
  if (activeYear) {
    setFormData((prev) => ({ ...prev, AccYear: activeYear.AccYearId || activeYear.AccYear }))
  }
}
        // setStandards(stdRes?.data?.data || stdRes?.data || [])
        // setDivisions(divRes?.data?.data || divRes?.data || [])
        setSubjects(subRes?.data?.data || subRes?.data || [])

        if ((mode === 'edit' || mode === 'view') && (id || selectedRow)) {
          const recordId = id || selectedRow?.timeTableMasterId || selectedRow?.id
          const res = await axiosInstance.get(`/timetable-byid/${recordId}`)
          const freshData = res?.data

          if (freshData) {
  const masterData = freshData.Master || freshData
  const detailsData = freshData.Details || []

  const matchedYear = years.find(
    (y) => y.AccYear === masterData.AccYear || String(y.AccYearId) === String(masterData.AccYearId)
  )

  setFormData({
    AccYear: matchedYear?.AccYearId || masterData.AccYearId || masterData.AccYear || '',  // ← FIX
    StandardId: (masterData.StandardId || '').toString(),
    DivisionId: (masterData.DivisionId || '').toString(),
    Remark: masterData.Remark || '',
    Status: masterData.Status === true || masterData.Status === 1,
  })

            if (Array.isArray(detailsData) && detailsData.length > 0) {
              const mapped = detailsData.map((d) => ({
                DayName: d.DayName || '',
                PeriodNo: d.PeriodNo?.toString() || '',
                SubjectId: (d.SubjectId || '').toString(),
                Status: d.Status === true || d.Status === 1,
              }))
              setDetails(mapped)
              // Expand period rows if saved data has more than default
              const maxPeriod = Math.max(...mapped.map((d) => parseInt(d.PeriodNo) || 0))
              if (maxPeriod > DEFAULT_PERIODS) setPeriodCount(maxPeriod)
            }
          } else if (selectedRow) {
            setFormData({
              AccYear: selectedRow.AccYear || '',
              StandardId: (selectedRow.StandardId || '').toString(),
              DivisionId: (selectedRow.DivisionId || '').toString(),
              Remark: selectedRow.Remark || '',
              Status: true,
            })
          }
        }
      } catch (err) {
        console.error('Failed to load form data:', err)
        showToast.error(t('menus.timetable.toast.error') || 'Failed to load data')
      } finally {
        setIsLoading(false)
        if (mode === 'add') setTimeout(() => firstFieldRef.current?.focus(), 100)
      }
    }

    loadAll()
  }, [selectedBranchId, id, mode])

  /* ── Keyboard Shortcut ── */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (!isReadOnly) handleSave()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [formData, details, isReadOnly])

  /* ── Period Row Handlers ── */

  const addPeriodRow = () => setPeriodCount((prev) => prev + 1)

  const removePeriodRow = () => {
    if (periodCount <= 1) return
    // Remove all detail entries for the last period
    setDetails((prev) => prev.filter((d) => String(d.PeriodNo) !== String(periodCount)))
    setPeriodCount((prev) => prev - 1)
  }

  /* ── Form Handlers ── */

  const handleChange = (field, value) => {
    if (field === 'StandardId') {
      setFormData((prev) => ({ ...prev, StandardId: value, DivisionId: '' }))
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }))
    }
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  /* ── Validation ── */

  const validateForm = () => {
    const newErrors = {}
    if (!formData.AccYear) newErrors.AccYear = t('common.validation.required') || 'Required'
    if (!formData.StandardId) newErrors.StandardId = t('common.validation.required') || 'Required'
    if (!formData.DivisionId) newErrors.DivisionId = t('common.validation.required') || 'Required'

    const filledDetails = details.filter((d) => d.SubjectId)
    if (filledDetails.length === 0) {
      newErrors.details = 'At least one subject must be selected in the timetable'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ── Save ── */

  const handleSave = async () => {
    if (isSaving || isReadOnly) return
    if (!validateForm()) return

    try {
      setIsSaving(true)

      const filledDetails = details.filter((d) => d.SubjectId)

      const payload = {
        AccYear: formData.AccYear,
        StandardId: parseInt(formData.StandardId),
        DivisionId: parseInt(formData.DivisionId),
        Remark: formData.Remark?.trim() || '',
        Status: formData.Status,
        branchId: selectedBranchId,
        userId: userId,
        TimeTableDetails: filledDetails.map((d) => ({
          DayName: d.DayName,
          PeriodNo: d.PeriodNo,
          SubjectId: parseInt(d.SubjectId),
          Status: d.Status,
        })),
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-timetable', { ...payload, CreatedUser: String(userId) })
        showToast.success(t('menus.timetable.toast.added') || 'Timetable added successfully')
      }

      if (mode === 'edit') {
        const recordId = id || selectedRow?.timeTableMasterId || selectedRow?.id
        await axiosInstance.post(`/update-timetable/${recordId}`, {
          ...payload,
          ModifiedUser: String(userId),
        })
        showToast.success(t('menus.timetable.toast.updated') || 'Timetable updated successfully')
      }

      navigate('/timetable')
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(
        err?.response?.data?.message ||
          err?.message ||
          t('menus.timetable.toast.error') ||
          'Save failed'
      )
    } finally {
      setIsSaving(false)
    }
  }

  const pageTitle =
    mode === 'add'
      ? t('menus.timetable.modal.add') || 'Add Timetable'
      : mode === 'edit'
      ? t('menus.timetable.modal.edit') || 'Edit Timetable'
      : t('menus.timetable.modal.view') || 'View Timetable'

  /* ── Render ── */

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
      <Navbar
  menus={menus}
  pageTitle={t('apps.timetable') || 'Master'}
  subTitle={pageTitle}
  actionButtons={
    isReadOnly
      ? [
          {
            label: t('common.actions.cancel') || 'Cancel',
            onClick: () => navigate('/timetable'),
            className: 'bg-gray-500 hover:bg-gray-600',
            icon: <FaTimes size={12} />,
          },
        ]
      : [
          {
            label: t('common.actions.cancel') || 'Cancel',
            onClick: () => navigate('/timetable'),
            className: 'bg-gray-500 hover:bg-gray-600',
            icon: <FaTimes size={12} />,
          },
          ...((mode === 'edit' ? canEdit : canAdd) ? [{
            label: isSaving
              ? t('common.saving') || 'Saving...'
              : mode === 'edit'
              ? t('common.actions.update') || 'Update'
              : t('common.actions.save') || 'Save',
            onClick: handleSave,
            disabled: isSaving,
            icon: <FaSave size={12} />,
          }] : []),
        ]
  }
/>

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">

          {/* Card Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 shrink-0">
            <h2 className="text-sm font-semibold text-gray-800">{pageTitle}</h2>
          </div>

          {isLoading ? (
            <div className="flex-1 flex justify-center items-center">
              <span className="text-sm text-gray-500">{t('common.loading') || 'Loading...'}</span>
            </div>
          ) : (
            <>
              {/* Filters Row */}
              <div className="px-5 py-3 border-b border-gray-100 shrink-0">
                <div className="grid grid-cols-3 gap-4 max-w-3xl">

                  {/* Academic Year */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      {t('menus.timetable.form.accYear') || 'Academic Year'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      ref={firstFieldRef}
                      value={formData.AccYear}
                      disabled={isReadOnly}
                      className={`border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.AccYear ? 'border-red-500' : 'border-gray-300'
                      } ${isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                      onChange={(e) => handleChange('AccYear', e.target.value)}
                    >
                      <option value="">{t('common.select') || 'Select'}</option>
                      {academicYears.map((y) => (
                        <option key={y.AccYearId} value={y.AccYearId || y.AccYear}>
                          {y.AccYear}
                        </option>
                      ))}
                    </select>
                    {errors.AccYear && (
                      <span className="text-red-500 text-xs mt-0.5">{errors.AccYear}</span>
                    )}
                  </div>

                  {/* Standard */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      {t('menus.timetable.form.standard') || 'Standard'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.StandardId}
                      disabled={isReadOnly}
                      className={`border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.StandardId ? 'border-red-500' : 'border-gray-300'
                      } ${isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                      onChange={(e) => handleChange('StandardId', e.target.value)}
                    >
                      <option value="">{t('common.select') || 'Select'}</option>
                      {standards.map((s) => (
                        <option key={s.StandardId} value={s.StandardId}>
                          {s.Standard}
                        </option>
                      ))}
                    </select>
                    {errors.StandardId && (
                      <span className="text-red-500 text-xs mt-0.5">{errors.StandardId}</span>
                    )}
                  </div>

                  {/* Division */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      {t('menus.timetable.form.division') || 'Division'}{' '}
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.DivisionId}
                      disabled={isReadOnly || !formData.StandardId}
                      className={`border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        errors.DivisionId ? 'border-red-500' : 'border-gray-300'
                      } ${
                        isReadOnly || !formData.StandardId
                          ? 'bg-gray-100 cursor-not-allowed'
                          : 'bg-white'
                      }`}
                      onChange={(e) => handleChange('DivisionId', e.target.value)}
                    >
                      <option value="">{t('common.select') || 'Select'}</option>
                      {divisions.map((d) => (
                        <option key={d.DivisionId} value={d.DivisionId}>
                          {d.Division}
                        </option>
                      ))}
                    </select>
                    {errors.DivisionId && (
                      <span className="text-red-500 text-xs mt-0.5">{errors.DivisionId}</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Timetable Grid */}
              <div className="flex-1 overflow-auto px-5 py-4">
                {/* Toolbar */}
                <div className="flex items-center gap-2 mb-3">
                  <button
                    type="button"
                    onClick={addPeriodRow}
                    disabled={isReadOnly}
                 className="flex items-center gap-1.5 text-xs bg-[#0a1f44] hover:bg-[#0c2a5c] text-white px-3 py-1.5 rounded disabled:opacity-50 transition font-medium"
                  >
                    + Add Row
                  </button>
                  <button
                    type="button"
                    onClick={removePeriodRow}
                    disabled={isReadOnly || periodCount <= 1}
                    className="flex items-center gap-1.5 text-xs bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded disabled:opacity-40 transition font-medium"
                  >
                    − Remove Last Row
                  </button>
                  <span className="text-xs text-gray-400 ml-1">{periodCount} period{periodCount !== 1 ? 's' : ''}</span>
                </div>

                {errors.details && (
                  <p className="text-red-500 text-xs mb-2">{errors.details}</p>
                )}

                <table className="w-full border-collapse text-sm table-fixed">
                  <thead>
                    <tr>
                      {/* Period header */}
                      <th
                        className="border border-gray-300 bg-gray-100 text-gray-700 font-semibold text-center py-2.5 px-2 sticky left-0 z-10"
                        style={{ width: '72px', minWidth: '72px' }}
                      >
                        Period
                      </th>

                      {/* Day headers */}
                      {DAY_OPTIONS.map((day) => (
                        <th
                          key={day}
                          className="border border-gray-300 bg-[#0a1f44] hover:bg-[#0c2a5c] text-white font-semibold text-center py-2.5 px-2 transition"
                          style={{ minWidth: '130px' }}
                        >
                          {day}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {Array.from({ length: periodCount }, (_, i) => i + 1).map((period) => (
                      <tr key={period} className={period % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                        {/* Period Number */}
                        <td className="border border-gray-300 bg-gray-100 text-center font-bold text-gray-700 py-2 px-2 sticky left-0 z-10">
                          {period}
                        </td>

                        {/* Subject cell per day */}
                        {DAY_OPTIONS.map((day) => (
                          <td key={day} className="border border-gray-300 p-1.5">
                            <select
                              value={getSubjectId(period, day)}
                              disabled={isReadOnly}
                              className={`w-full px-2 py-1 text-xs rounded border focus:outline-none focus:ring-1 focus:ring-blue-500 border-gray-300 ${
                                isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                              }`}
                              onChange={(e) => handleGridChange(period, day, e.target.value)}
                            >
                              <option value="">— Select —</option>
                              {subjects.map((s) => (
                                <option key={s.SubjectId || s.id} value={s.SubjectId || s.id}>
                                  {s.SubjectName || s.Subject}
                                </option>
                              ))}
                            </select>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              {/* <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-200 bg-gray-50 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/timetable')}
                  disabled={isSaving}
                  className="px-5 py-2 text-sm rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50 font-medium transition"
                >
                  {t('common.actions.cancel') || 'Cancel'}
                </button>

                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={isSaving}
                    className="px-5 py-2 text-sm rounded bg-blue-600 hover:bg-blue-700 text-white font-medium disabled:opacity-50 transition"
                  >
                    {isSaving
                      ? t('common.saving') || 'Saving...'
                      : `${t('common.actions.save') || 'Save'} (Ctrl+S)`}
                  </button>
                )}
              </div> */}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default TimetableModal