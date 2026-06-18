import React, { useEffect, useState, useMemo } from 'react'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import apps from '../../../../../utils/menuData'
import { useLocation } from 'react-router-dom'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import MonthlyAttendanceReportFilter from './MonthlyAttendanceReportFilter'
import useReportExport from '../../../../../hooks/useReportExport'

/* ── Days in each month (non-leap; Feb handled at runtime) ── */
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

const getDaysInMonth = (month, accYear) => {
  let year = new Date().getFullYear()

  if (accYear) {
    const parts = accYear.split('-')

    year =
      month <= 6
        ? parseInt(parts[1] || parts[0], 10)
        : parseInt(parts[0], 10)
  }

  if (month === 2) {
    const isLeap =
      (year % 4 === 0 && year % 100 !== 0) ||
      year % 400 === 0

    return isLeap ? 29 : 28
  }

  return DAYS_IN_MONTH[month - 1] || 31
}

const MonthlyAttendanceReport = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()

  const feesApp = apps.find(
    (a) => a.url === '/attendance'
  )

  const branchId = useSelector(
    (state) =>
      state.auth.userData.branchId || 1
  )

  const userId = useSelector(
    (state) => state.auth.userData?.id
  )

  const usergroupId = useSelector((state) => state.auth.userData?.usergroupId)
const isAdmin = usergroupId === 1

const stdDiv = useSelector((state) => state.stdDiv)

const standardList = useMemo(() => {
  if (isAdmin) {
    if (Array.isArray(stdDiv?.standards) && stdDiv.standards.length > 0)
      return stdDiv.standards
  }
  return Array.isArray(stdDiv?.tutorshipClasses) ? stdDiv.tutorshipClasses : []
}, [stdDiv, isAdmin])

  const {
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('monthlyAttendanceReport')

  const {
    exportGenericToExcel,
    exportGenericToPdf,
    exportGenericToCsv,
  } = useReportExport()

  const [reportData, setReportData] =
    useState([])

  const [loading, setLoading] =
    useState(false)

  const [viewMode, setViewMode] =
    useState('summary')

  const getCurrentMonth = () =>
    new Date().getMonth() + 1

  const [filters, setFilters] = useState({
    month: getCurrentMonth(),
    accYear: '',
    standardId: '',
    divisionId: '',
  })

  /* ================= DEFAULT VISIBLE ================= */



  /* ── How many day-columns to show ── */

  const totalDays = useMemo(
    () =>
      getDaysInMonth(
        Number(filters.month) ||
          getCurrentMonth(),
        filters.accYear
      ),
    [filters.month, filters.accYear]
  )

    const summaryVisibleColumns = [
  '_slNo',
  'Admno',
  'Name',
  'Gender',
  'TotalAttendance',
  'TotalAbsent',
  '_attendancePct',
]

const detailedVisibleColumns = [
  '_slNo',
  'Admno',
  'Name',
  'Gender',
  ...Array.from(
    { length: totalDays },
    (_, i) => `Day${i + 1}`
  ),
  'TotalAttendance',
  'TotalAbsent',
  '_attendancePct',
]

  const [visibleColumnKeys, setVisibleColumnKeys] =
  useState(summaryVisibleColumns)

  useEffect(() => {
  if (viewMode === 'summary') {
    setVisibleColumnKeys(
      summaryVisibleColumns
    )
  } else {
    setVisibleColumnKeys(
      detailedVisibleColumns
    )
  }
}, [viewMode, totalDays])

  /* ================= BUILD PAYLOAD ================= */

  const buildPayload = (f) => ({
    month: f.month
      ? Number(f.month)
      : getCurrentMonth(),

    accYear: f.accYear || '',

    standardId: f.standardId
      ? Number(f.standardId)
      : '',

    divisionId: f.divisionId
      ? Number(f.divisionId)
      : '',

    branchId: Number(branchId),

    userId: userId,
  })

  /* ================= FETCH DATA ================= */

  const fetchReport = async (
    currentFilters = filters
  ) => {
    try {
      setLoading(true)

      const res = await axiosInstance.post(
        'class-wise-attendance-report-bymonth',
        buildPayload(currentFilters)
      )

      setReportData(
        res.data?.data || res.data || []
      )
    } catch (err) {
      console.error(
        'Error fetching monthly attendance report:',
        err
      )

      showToast.error(
        'Failed to load monthly attendance report'
      )

      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport()
  }, [])

  /* ================= PROCESSED DATA ================= */

  const processedData = useMemo(
    () =>
      reportData.map((item, idx) => ({
        ...item,
        _slNo: idx + 1,
      })),
    [reportData]
  )

  /* ================= FOOTER TOTALS ================= */

  const footerData = useMemo(() => {
    const sum = (key) =>
      reportData.reduce(
        (acc, item) =>
          acc + parseFloat(item[key] || 0),
        0
      )

    return {
      TotalAttendance: sum(
        'TotalAttendance'
      ),
      TotalAbsent: sum('TotalAbsent'),
    }
  }, [reportData])

  /* ================= FILTER HANDLERS ================= */

  const handleFilterChange = (
    field,
    value
  ) =>
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }))

  const handleSearch = () =>
    fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = {
      month: getCurrentMonth(),
      accYear: '',
      standardId: '',
      divisionId: '',
    }

    setFilters(cleared)

    fetchReport(cleared)
  }

  const handleRefresh = () =>
    fetchReport(filters)

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) {
    return (
      <NoAccess
        message={message.view}
      />
    )
  }

  /* ================= DAY CELL RENDERER ================= */

  const renderDayCell = (value) => {
    if (
      value === null ||
      value === undefined ||
      value === ''
    ) {
      return (
        <span className="text-gray-300 text-xs">
          –
        </span>
      )
    }

    const v = String(value).trim()

    if (v === '1') {
      return (
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-green-100 text-green-700 text-xs font-bold">
          P
        </span>
      )
    }

    if (v === '0') {
      return (
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-100 text-red-700 text-xs font-bold">
          A
        </span>
      )
    }

    return (
      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-yellow-100 text-yellow-700 text-xs font-bold">
        {v}
      </span>
    )
  }

  /* ================= SUMMARY COLUMNS ================= */

  const summaryColumns = [
    {
      key: '_slNo',
      label: 'Sl No',
      align: 'center',
      width: '80px',
      render: (v) => v,
    },
    {
      key: 'Admno',
      label: 'Adm No',
      align: 'left',
      width: '90px',
      render: (v) => v || '-',
    },
    {
      key: 'Name',
      label: 'Student Name',
      align: 'left',
      width: '190px',
      render: (v) => v || '-',
    },
    {
      key: 'Gender',
      label: 'Gender',
      align: 'center',
      width: '70px',
      render: (v) => v || '-',
    },
    {
      key: 'TotalAttendance',
      label: 'Present',
      align: 'center',
      width: '70px',
      render: (v) => (
        <span className="text-green-700 font-semibold">
          {v ?? '-'}
        </span>
      ),
    },
    {
      key: 'TotalAbsent',
      label: 'Absent',
      align: 'center',
      width: '70px',
      render: (v) => (
        <span className="text-red-700 font-semibold">
          {v ?? '-'}
        </span>
      ),
    },
    {
      key: '_attendancePct',
      label: 'Att %',
      align: 'center',
      width: '70px',
      render: (_, row) => {
        const present = parseFloat(
          row.TotalAttendance || 0
        )

        const absent = parseFloat(
          row.TotalAbsent || 0
        )

        const total = present + absent

        const pct =
          total > 0
            ? (present / total) * 100
            : 0

        const color =
          pct >= 90
            ? 'text-green-700'
            : pct >= 75
            ? 'text-yellow-700'
            : 'text-red-700'

        return (
          <span
            className={`font-semibold ${color}`}
          >
            {pct.toFixed(1)}%
          </span>
        )
      },
    },
  ]

  /* ================= DETAILED COLUMNS ================= */

  const dayColumns = Array.from(
    { length: totalDays },
    (_, i) => {
      const dayNum = i + 1

      return {
        key: `Day${dayNum}`,
        label: String(dayNum),
        align: 'center',
        width: '38px',
        render: (value) =>
          renderDayCell(value),
      }
    }
  )

  const detailedColumns = [
    {
      key: '_slNo',
      label: 'Sl No',
      align: 'center',
      width: '80px',
      render: (v) => v,
    },
    {
      key: 'Admno',
      label: 'Adm No',
      align: 'left',
      width: '90px',
      render: (v) => v || '-',
    },
    {
      key: 'Name',
      label: 'Student Name',
      align: 'left',
      width: '190px',
      render: (v) => v || '-',
    },
    {
      key: 'Gender',
      label: 'Gender',
      align: 'center',
      width: '70px',
      render: (v) => v || '-',
    },

    ...dayColumns,

    {
      key: 'TotalAttendance',
      label: 'Present',
      align: 'center',
      width: '70px',
      render: (v) => (
        <span className="text-green-700 font-semibold">
          {v ?? '-'}
        </span>
      ),
    },
    {
      key: 'TotalAbsent',
      label: 'Absent',
      align: 'center',
      width: '70px',
      render: (v) => (
        <span className="text-red-700 font-semibold">
          {v ?? '-'}
        </span>
      ),
    },
    {
      key: '_attendancePct',
      label: 'Att %',
      align: 'center',
      width: '70px',
      render: (_, row) => {
        const present = parseFloat(
          row.TotalAttendance || 0
        )

        const absent = parseFloat(
          row.TotalAbsent || 0
        )

        const total = present + absent

        const pct =
          total > 0
            ? (present / total) * 100
            : 0

        const color =
          pct >= 90
            ? 'text-green-700'
            : pct >= 75
            ? 'text-yellow-700'
            : 'text-red-700'

        return (
          <span
            className={`font-semibold ${color}`}
          >
            {pct.toFixed(1)}%
          </span>
        )
      },
    },
  ]

  const columns =
    viewMode === 'summary'
      ? summaryColumns
      : detailedColumns

  /* ================= EXPORT ================= */

  const exportColumns = columns
    .filter((col) =>
      visibleColumnKeys.includes(
        col.key
      )
    )
    .map((col) => ({
      key: col.key,
      label: col.label,
      align: col.align || 'left',
      width:
        Math.round(
          parseInt(col.width) / 7
        ) || 14,
    }))

  const getExportOptions = () => ({
    fileName:
      'Monthly_Attendance_Report',

    title:
      'Class Wise Monthly Attendance Report',

    subtitle:
      viewMode === 'summary'
        ? 'Summary Report'
        : 'Detailed Report',

    columns: exportColumns,

    data: processedData,

    theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!reportData.length) {
      return showToast.error(
        'No data to export'
      )
    }

    exportGenericToExcel(
      getExportOptions()
    )
  }

  const handleExportPdf = () => {
    if (!reportData.length) {
      return showToast.error(
        'No data to export'
      )
    }

    exportGenericToPdf({
      ...getExportOptions(),
      orientation: 'landscape',
    })
  }

  const handleExportCsv = () => {
    if (!reportData.length) {
      return showToast.error(
        'No data to export'
      )
    }

    exportGenericToCsv(
      getExportOptions()
    )
  }

  /* ================= RENDER ================= */

  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={menus}
        pageTitle={
          t('apps.attendance') ||
          'School'
        }
        appIcon={feesApp?.icon}
        subTitle="Class Wise Monthly Attendance Report"
        actionButtons={[
          {
            label:
              t(
                'common.actions.refresh'
              ) || 'Refresh',

            onClick: handleRefresh,

            disabled: loading,

            variant: 'outline',

            icon: (
              <svg
                className={`w-4 h-4 ${
                  loading
                    ? 'animate-spin'
                    : ''
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            ),
          },
        ]}
        rightSideActionButtons={[
          ...(reportData.length > 0
            ? [
                {
                  label:
                    'Export Report',

                  variant:
                    'primary',

                  icon: (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                  ),

                  dropdown: [
  {
    label: 'Excel (.xlsx)',
    icon: (
      <svg
        className="w-4 h-4 text-emerald-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <rect
          x="3"
          y="3"
          width="18"
          height="18"
          rx="2"
          strokeWidth={2}
        />
        <path
          d="M3 9h18M3 15h18M9 3v18"
          strokeWidth={2}
        />
      </svg>
    ),
    onClick: handleExportExcel,
  },

  {
    label: 'PDF (.pdf)',
    icon: (
      <svg
        className="w-4 h-4 text-red-500"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
          strokeWidth={2}
        />
        <polyline
          points="14 2 14 8 20 8"
          strokeWidth={2}
        />
      </svg>
    ),
    onClick: handleExportPdf,
  },

  {
    label: 'CSV (.csv)',
    icon: (
      <svg
        className="w-4 h-4 text-blue-500"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
          strokeWidth={2}
        />
        <polyline
          points="7 10 12 15 17 10"
          strokeWidth={2}
        />
        <line
          x1="12"
          y1="15"
          x2="12"
          y2="3"
          strokeWidth={2}
        />
      </svg>
    ),
    onClick: handleExportCsv,
  },
] 
                },
              ]
            : []),
        ]}
      />

      <MonthlyAttendanceReportFilter
  filters={filters}
  onFilterChange={handleFilterChange}
  onSearch={handleSearch}
  onClearFilters={handleClearFilters}
  recordCount={reportData.length}
  loading={loading}
  standardList={standardList}
  isAdmin={isAdmin}
/>

      {/* ================= TOGGLE ================= */}

      <div className="flex items-center gap-6 px-4 py-2 bg-white border-b">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="viewMode"
            value="summary"
            checked={
              viewMode === 'summary'
            }
            onChange={() =>
              setViewMode('summary')
            }
          />

          <span className="text-sm font-medium">
            Summary
          </span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="radio"
            name="viewMode"
            value="detailed"
            checked={
              viewMode === 'detailed'
            }
            onChange={() =>
              setViewMode('detailed')
            }
          />

          <span className="text-sm font-medium">
            Detailed
          </span>
        </label>
      </div>

      <div>
        <ContentTable
          columns={columns}
          data={processedData}
          actions={[]}
          loading={loading}
          emptyMessage="No monthly attendance records found"
          footerData={footerData}
          maxHeight="56vh"
          onVisibleColumnsChange={
            setVisibleColumnKeys
          }
          defaultVisibleColumns={
  viewMode === 'summary'
    ? summaryVisibleColumns
    : detailedVisibleColumns
} 
        />
      </div>
    </div>
  )
}

export default MonthlyAttendanceReport