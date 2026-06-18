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
import SchoolWiseAttendanceFilter from './SchoolWiseAttendanceFilter'
import useReportExport from '../../../../../hooks/useReportExport'

const SchoolWiseAttendance = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()

  const attendanceApp = apps.find(
    (a) => a.url === '/attendance'
  )

  const branchId = useSelector(
    (state) =>
      state.auth.userData.branchId || 1
  )

  const userId = useSelector(
    (state) => state.auth.userData?.id
  )

  const {
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('schoolWiseAttendance')

  const {
    exportGenericToExcel,
    exportGenericToPdf,
    exportGenericToCsv,
  } = useReportExport()

  const [reportData, setReportData] =
    useState([])

  const [loading, setLoading] =
    useState(false)

  const getTodayDate = () =>
    new Date()
      .toISOString()
      .split('T')[0]

  const [filters, setFilters] = useState({
    date: getTodayDate(),
    accYear: '',
  })

  /* ================= DEFAULT VISIBLE ================= */

  const defaultVisible = [
    '_slNo',
    'TotalPresent',
    'TotalAbsent',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] =
    useState(defaultVisible)

  /* ================= BUILD PAYLOAD ================= */

  const buildPayload = (f) => ({
    date: f.date || getTodayDate(),

    accYear: f.accYear || '',

    branchId: Number(branchId),

    userId: userId,
  })

  /* ================= FETCH DATA ================= */

  const fetchReport = async (
    currentFilters = filters
  ) => {
    try {
      setLoading(true)

      const res =
        await axiosInstance.post(
          'school-wise-attendance',
          buildPayload(currentFilters)
        )

      setReportData(
        res.data?.data || res.data || []
      )
    } catch (err) {
      console.error(
        'Error fetching school wise attendance:',
        err
      )

      showToast.error(
        'Failed to load school wise attendance'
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
      TotalPresent: sum('TotalPresent'),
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
      date: getTodayDate(),
      accYear: '',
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

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    {
      key: '_slNo',
      label: 'Sl No',
      align: 'center',
      width: '80px',
      render: (v) => v,
    },
    {
      key: 'TotalPresent',
      label: 'Total Present',
      align: 'center',
      width: '150px',
      render: (v) => (
        <span className="text-green-700 font-semibold">
          {v ?? '-'}
        </span>
      ),
    },
    {
      key: 'TotalAbsent',
      label: 'Total Absent',
      align: 'center',
      width: '150px',
      render: (v) => (
        <span className="text-red-700 font-semibold">
          {v ?? '-'}
        </span>
      ),
    },
  ]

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
      'School_Wise_Attendance_Report',

    title: 'School Wise Attendance',

    subtitle: filters.date
      ? `Date: ${filters.date}`
      : '',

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
        appIcon={attendanceApp?.icon}
        subTitle="School Wise Attendance"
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

      <SchoolWiseAttendanceFilter
        filters={filters}
        onFilterChange={
          handleFilterChange
        }
        onSearch={handleSearch}
        onClearFilters={
          handleClearFilters
        }
        recordCount={reportData.length}
        loading={loading}
      />

      <div>
        <ContentTable
          columns={columns}
          data={processedData}
          actions={[]}
          loading={loading}
          emptyMessage="No attendance records found"
          footerData={footerData}
          maxHeight="56vh"
          onVisibleColumnsChange={
            setVisibleColumnKeys
          }
          defaultVisibleColumns={
            defaultVisible
          }
        />
      </div>
    </div>
  )
}

export default SchoolWiseAttendance