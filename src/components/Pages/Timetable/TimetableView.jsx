// src/components/pages/timetable/TimetableView.jsx
import React, { useEffect, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { FaTimes } from 'react-icons/fa'
import Navbar from '../../Common/Navbar'
import axiosInstance from '../../../utils/axiosConfig'
import { showToast } from '../../../utils/toast'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'
import { apps } from '../../../utils/menuData'

const BRANCH_ID = 1
const DAY_OPTIONS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday']

/* ── Read-only label+value field ── */
const ReadOnlyField = ({ label, value }) => (
  <div className="flex flex-col">
    <label className="text-xs font-medium text-gray-600 mb-1">{label}</label>
    <div className="border border-gray-200 rounded px-2 py-1.5 text-sm bg-gray-50 text-gray-800 min-h-[34px]">
      {value || <span className="text-gray-400">—</span>}
    </div>
  </div>
)

const TimetableView = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { id } = useParams()

  const selectedRow = location.state?.row || null
  const userId = useSelector((state) => state.auth.userData.id)
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  // Redux standards
  const { standards: rawStandards } = useSelector((state) => state.stdDiv)
  const standardList = Array.isArray(rawStandards)
    ? rawStandards
    : Array.isArray(rawStandards?.Standard)
    ? rawStandards.Standard
    : []

  const masterApp = apps.find((app) => app.url === '/Master' || app.url === '/master')
  const menus = masterApp?.menus || []

  const {
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('timetable')

  // Data
  const [masterData, setMasterData] = useState(null)
  const [details, setDetails] = useState([])
  const [periodCount, setPeriodCount] = useState(0)
  const [academicYears, setAcademicYears] = useState([])
  const [subjects, setSubjects] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  /* ── Permission guards ── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  if (!canView) return <NoAccess message={message.view} />

  /* ── Fetch ── */
  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true)
        const recordId = id || selectedRow?.timeTableMasterId || selectedRow?.id

        const [yearRes, subRes, ttRes] = await Promise.all([
          axiosInstance.post(`/accyears`, { branchId: selectedBranchId, userId }),
axiosInstance.post(`/subjects`, { branchId: selectedBranchId, userId }),
          axiosInstance.get(`/timetable-byid/${recordId}`),
        ])

        setAcademicYears(yearRes?.data?.data || yearRes?.data || [])
        setSubjects(subRes?.data?.data || subRes?.data || [])

        const fresh = ttRes?.data
        if (fresh) {
          const master = fresh.Master || fresh
          const detailsData = fresh.Details || []

          setMasterData({
            AccYear: master.AccYear || master.AccYearId || '',
            AccYearId: master.AccYearId || master.AccYear || '',
            StandardId: String(master.StandardId || ''),
            DivisionId: String(master.DivisionId || ''),
            Remark: master.Remark || '',
            Status: master.Status === true || master.Status === 1,
          })

          const mapped = Array.isArray(detailsData)
            ? detailsData.map((d) => ({
                DayName: d.DayName || '',
                PeriodNo: String(d.PeriodNo || ''),
                SubjectId: String(d.SubjectId || ''),
              }))
            : []

          setDetails(mapped)

          const maxPeriod =
            mapped.length > 0
              ? Math.max(...mapped.map((d) => parseInt(d.PeriodNo) || 0))
              : 0
          setPeriodCount(maxPeriod)
        }
      } catch (err) {
        console.error('TimetableView fetch failed:', err)
        showToast.error(t('menus.timetable.toast.error') || 'Failed to load data')
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [id, selectedBranchId, userId])

  /* ── Helpers ── */

  const getSubjectName = (periodNo, dayName) => {
    const entry = details.find(
      (d) => String(d.PeriodNo) === String(periodNo) && d.DayName === dayName
    )
    if (!entry?.SubjectId) return null
    const subject = subjects.find(
      (s) => String(s.SubjectId || s.id) === String(entry.SubjectId)
    )
    return subject?.SubjectName || subject?.Subject || null
  }

  const getAccYearLabel = () => {
    if (!masterData) return '—'
    const found = academicYears.find(
      (y) =>
        String(y.AccYearId) === String(masterData.AccYearId) ||
        String(y.AccYear) === String(masterData.AccYear)
    )
    return found?.AccYear || masterData.AccYear || '—'
  }

  const getStandardLabel = () => {
    if (!masterData?.StandardId) return '—'
    const found = standardList.find(
      (s) => String(s.StandardId) === String(masterData.StandardId)
    )
    return found?.Standard || '—'
  }

  const getDivisionLabel = () => {
    if (!masterData?.StandardId || !masterData?.DivisionId) return '—'
    const standard = standardList.find(
      (s) => String(s.StandardId) === String(masterData.StandardId)
    )
    const divList = Array.isArray(standard?.Division) ? standard.Division : []
    const found = divList.find(
      (d) => String(d.DivisionId) === String(masterData.DivisionId)
    )
    return found?.Division || '—'
  }

  /* ── Loading / Empty ── */
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!masterData) {
    return (
      <div className="flex items-center justify-center h-screen text-gray-500 text-sm">
        {t('common.noData') || 'No data found'}
      </div>
    )
  }

  /* ── Render ── */
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Navbar
        menus={menus}
        pageTitle={t('apps.timetable') || 'Master'}
        subTitle={t('menus.timetable.modal.view') || 'View Timetable'}
        actionButtons={[
          {
            label: t('common.actions.cancel') || 'Cancel',
            onClick: () => navigate('/timetable'),
            icon: <FaTimes size={12} />,
            variant: 'outline',
          },
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">

          {/* Card Header */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 shrink-0">
            <h2 className="text-sm font-semibold text-gray-800">
              {t('menus.timetable.modal.view') || 'View Timetable'}
            </h2>
            {/* Status badge */}
            <span
              className={`px-2 py-0.5 text-xs font-semibold rounded ${
                masterData.Status
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {masterData.Status
                ? t('common.status.active') || 'Active'
                : t('common.status.inactive') || 'Inactive'}
            </span>
          </div>

          {/* AccYear / Standard / Division — read-only row */}
          <div className="px-5 py-3 border-b border-gray-100 shrink-0">
            <div className="grid grid-cols-3 gap-4 max-w-3xl">
              <ReadOnlyField
                label={t('menus.timetable.form.accYear') || 'Academic Year'}
                value={getAccYearLabel()}
              />
              <ReadOnlyField
                label={t('menus.timetable.form.standard') || 'Standard'}
                value={getStandardLabel()}
              />
              <ReadOnlyField
                label={t('menus.timetable.form.division') || 'Division'}
                value={getDivisionLabel()}
              />
            </div>
          </div>

          {/* Timetable Grid */}
          <div className="flex-1 overflow-auto px-5 py-4">
            {periodCount === 0 ? (
              <p className="text-sm text-gray-400 italic">
                {t('menus.timetable.empty') || 'No timetable entries found'}
              </p>
            ) : (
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
                  {Array.from({ length: periodCount }, (_, i) => i + 1)
  .filter((period) =>
    DAY_OPTIONS.some((day) => getSubjectName(period, day) !== null)
  )
  .map((period) => (
                    <tr
                      key={period}
                      className={period % 2 === 0 ? 'bg-gray-50' : 'bg-white'}
                    >
                      {/* Period Number */}
                      <td className="border border-gray-300 bg-gray-100 text-center font-bold text-gray-700 py-2 px-2 sticky left-0 z-10">
                        {period}
                      </td>

                      {/* Subject name per day — plain text, no select */}
                      {DAY_OPTIONS.map((day) => {
                        const subjectName = getSubjectName(period, day)
                        return (
                          <td
                            key={day}
                            className="border border-gray-300 p-1.5"
                          >
                            <div className="w-full px-2 py-1 text-xs rounded border border-gray-200 bg-gray-50 text-gray-800 min-h-[26px] flex items-center">
                              {subjectName ?? (
                                <span className="text-gray-300">—</span>
                              )}
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}

export default TimetableView