import React, { useEffect, useState, useMemo } from 'react'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import apps from '../../../../../utils/menuData'
import { useLocation, useNavigate } from 'react-router-dom'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import AttendanceReportFilter from './AttentanceReportFilter'
import useReportExport from '../../../../../hooks/useReportExport'

const AttendanceReport = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const feesApp = apps.find((a) => a.url === '/attendance')

  const branchId = useSelector((state) => state.auth.userData.branchId || 1)
  const userId = useSelector((state) => state.auth.userData?.id)
  const usergroupId = useSelector((state) => state.auth.userData?.usergroupId)
const isAdmin = usergroupId === 1
  const stdDiv = useSelector((state) => state.stdDiv)
  console.log('stdDiv from redux:', JSON.stringify(stdDiv)?.slice(0, 300))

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
  } = usePermission('studentattendanceReport')

  const {
    exportGenericToExcel,
    exportGenericToPdf,
    exportGenericToCsv,
  } = useReportExport()

  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)

  const getTodayDate = () => new Date().toISOString().split('T')[0]

  const defaultVisible = [
    '_slNo',
    'Admno',
    'Name',
    'Gender',
    'Status',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] =
    useState(defaultVisible)

  const [filters, setFilters] = useState({
    date: getTodayDate(),
    accYear: '',
    standardId: '',
    divisionId: '',
  })

  /* ================= BUILD PAYLOAD ================= */

  const buildPayload = (currentFilters) => ({
    date: currentFilters.date || getTodayDate(),
    accYear: currentFilters.accYear || '',
    standardId: currentFilters.standardId
      ? Number(currentFilters.standardId)
      : '',
    divisionId: currentFilters.divisionId
      ? Number(currentFilters.divisionId)
      : '',
    branchId: Number(branchId),
    userId: userId,
  })

  /* ================= FETCH DATA ================= */

  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)

      const payload = buildPayload(currentFilters)

      const res = await axiosInstance.post(
        'class-wise-attendance-report-byday',
        payload
      )

      const rawData = res.data?.data || res.data || []

      setReportData(rawData)
    } catch (err) {
      console.error('Error fetching attendance report:', err)
      showToast.error('Failed to load attendance report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport()
  }, [])

  /* ================= PROCESSED DATA ================= */

  const processedData = useMemo(() => {
    return reportData.map((item, idx) => ({
      ...item,
      _slNo: idx + 1,
    }))
  }, [reportData])

  /* ================= FOOTER TOTALS ================= */

  const footerData = useMemo(() => {
    const sum = (key) =>
      reportData.reduce(
        (acc, item) => acc + parseFloat(item[key] || 0),
        0
      )

    return {
      TotalStudents: sum('TotalStudents'),
      PresentCount: sum('PresentCount'),
      AbsentCount: sum('AbsentCount'),
      LeaveCount: sum('LeaveCount'),
    }
  }, [reportData])

  /* ================= FILTER HANDLERS ================= */

  const handleFilterChange = (fieldName, value) => {
  setFilters(prev => ({ ...prev, [fieldName]: value }))
}

  const handleSearch = () => {
    fetchReport(filters)
  }

  const handleClearFilters = () => {
    const clearedFilters = {
      date: getTodayDate(),
      accYear: '',
      standardId: '',
      divisionId: '',
    }

    setFilters(clearedFilters)
    fetchReport(clearedFilters)
  }

  const handleRefresh = () => fetchReport(filters)

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) {
    return <NoAccess message={message.view} />
  }

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    {
      key: '_slNo',
      label: 'Sl no',
      align: 'center',
      width: '80px',
      render: (value) => value,
    },
    {
      key: 'Admno',
      label: 'Adm No',
      align: 'left',
      width: '100px',
      render: (value) => value || '-',
    },
    {
      key: 'Name',
      label: 'Student Name',
      align: 'left',
      width: '200px',
      render: (value) => value || '-',
    },
    {
      key: 'Gender',
      label: 'Gender',
      align: 'center',
      width: '80px',
      render: (value) => value || '-',
    },
    {
  key: 'Status',
  label: 'Status',
  align: 'center',
  width: '100px',
  render: (value) => {
    const statusValue = String(value)

    const statusText =
      statusValue === '1'
        ? 'Present'
        : statusValue === '0'
        ? 'Absent'
        : '-'

    const colorClass =
      statusValue === '1'
        ? 'text-green-700 bg-green-100'
        : statusValue === '0'
        ? 'text-red-700 bg-red-100'
        : 'text-gray-600 bg-gray-100'

    return (
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}
      >
        {statusText}
      </span>
    )
  },
},
  ]

  /* ================= EXPORT ================= */

  const exportColumns = columns
    .filter((col) => visibleColumnKeys.includes(col.key))
    .map((col) => ({
      key: col.key,
      label: col.label,
      align: col.align || 'left',
      width: Math.round(parseInt(col.width) / 7) || 14,
    }))

  const getExportOptions = () => ({
    fileName: 'Attendance_Report',
    title: 'Class Wise Attendance Report',
    subtitle: filters.date
      ? `Date: ${filters.date}`
      : '',
    columns: exportColumns,
    data: processedData,
    theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!reportData.length)
      return showToast.error('No data to export')

    exportGenericToExcel(getExportOptions())
  }

  const handleExportPdf = () => {
    if (!reportData.length)
      return showToast.error('No data to export')

    exportGenericToPdf({
      ...getExportOptions(),
      orientation: 'landscape',
    })
  }

  const handleExportCsv = () => {
    if (!reportData.length)
      return showToast.error('No data to export')

    exportGenericToCsv(getExportOptions())
  }

  /* ================= RENDER ================= */

  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={menus}
        pageTitle={t('apps.attendance') || 'School'}
        appIcon={feesApp?.icon}
        subTitle="Class Wise Attendance Report"
        actionButtons={[
          {
            label: t('common.actions.refresh') || 'Refresh',
            onClick: handleRefresh,
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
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
                  label: 'Export Report',
                  variant: 'primary',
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
                          className="w-3.5 h-3.5 text-emerald-600"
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
                          />
                          <path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: 'PDF (.pdf)',
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-red-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: 'CSV (.csv)',
                      icon: (
                        <svg
                          className="w-3.5 h-3.5 text-blue-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line
                            x1="12"
                            y1="15"
                            x2="12"
                            y2="3"
                          />
                        </svg>
                      ),
                      onClick: handleExportCsv,
                    },
                  ],
                },
              ]
            : []),
        ]}
      />

      <AttendanceReportFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        onClearFilters={handleClearFilters}
        recordCount={reportData.length}
        loading={loading}
        standardList={standardList}
        isAdmin={isAdmin}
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
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisible}
        />
      </div>
    </div>
  )
}

export default AttendanceReport