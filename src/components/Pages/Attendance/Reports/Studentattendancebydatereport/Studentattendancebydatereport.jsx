import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Navbar from '../../../../Common/Navbar'
import { apps } from '../../../../../utils/menuData'
import StudentAttendanceByDateFilter from './StudentAttendanceByDateFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const StudentAttendanceByDateReport = () => {
  const location = useLocation()
  const { t } = useTranslation()
  const { userData } = useSelector((state) => state.auth)
  const branchId = userData?.branchId
  const userId   = userData?.id

  const { canView, message } = usePermission('student-attendance-bydate-report')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const studentsApp = apps.find((app) => app.url === '/students/dashboard')
  const appMenus = studentsApp?.menus || []

  if (!canView) return <NoAccess message={message.view} />

  /* ─── State ──────────────────────────────────────────────────── */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading]       = useState(false)

  // Today's date as default (YYYY-MM-DD)
  const todayStr = new Date().toISOString().split('T')[0]

  const [filters, setFilters] = useState({
    admno:    '',
    date:     todayStr,
    accYear:  '',
    branchId: branchId || null,
    userId:   String(userId || '1'),
  })

  const defaultVisibleColumns = [
    'slNo', 'admno', 'studentname', 'standard', 'division',
    'date', 'attendanceStatus', 'inTime', 'outTime', 'remarks',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisibleColumns)

  /* ─── Build payload ──────────────────────────────────────────── */
  // API: POST /report/student-wise-attendance-report-bydate
  // Body: { "admno":"ADM01","date":"2026-02-21","accYear":"2025-2026","branchId":1,"userId":"1" }
  const buildPayload = (f) => ({
    admno:    f.admno    || null,
    date:     f.date     || null,
    accYear:  f.accYear  || null,
    branchId: branchId   || null,
    userId:   String(userId || '1'),
  })

  /* ─── Fetch ──────────────────────────────────────────────────── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(
        '/student-wise-attendance-report-bydate',
        buildPayload(currentFilters)
      )
      // API shape: { status: 200, error: false, message: '...', data: [...] }
      const rawData = Array.isArray(res.data?.data) ? res.data.data : []
      setReportData(Array.isArray(rawData) ? rawData : [])
    } catch (err) {
      // Backend returns 404 + { status: false, message: 'No records found' }
      const errData = err.response?.data
      if (
        err.response?.status === 404 &&
        errData?.status === false &&
        errData?.message?.toLowerCase().includes('no records')
      ) {
        setReportData([])
        return
      }
      console.error('Error fetching student attendance report:', err)
      showToast.error('Failed to load student attendance report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  /* ─── Auto-fetch on mount ────────────────────────────────────── */
  useEffect(() => {
    fetchReport(filters)
  }, [])

  /* ─── Processed data ─────────────────────────────────────────── */
  const processedData = useMemo(() =>
    reportData.map((item, index) => ({ ...item, slNo: index + 1 })),
  [reportData])

  /* ─── Summary counts ─────────────────────────────────────────── */
  const summary = useMemo(() => {
    const present = reportData.filter(
      (r) => String(r.attendanceStatus).toLowerCase() === 'present'
    ).length
    const absent  = reportData.filter(
      (r) => String(r.attendanceStatus).toLowerCase() === 'absent'
    ).length
    const late    = reportData.filter(
      (r) => String(r.attendanceStatus).toLowerCase() === 'late'
    ).length
    return { total: reportData.length, present, absent, late }
  }, [reportData])

  /* ─── Handlers ───────────────────────────────────────────────── */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = {
      admno:    '',
      date:     todayStr,
      accYear:  '',
      branchId: branchId || null,
      userId:   String(userId || '1'),
    }
    setFilters(cleared)
    fetchReport(cleared)
  }

  const handleRefresh = () => fetchReport(filters)

  /* ─── Attendance status badge helper ─────────────────────────── */
  const AttendanceBadge = ({ value }) => {
    if (!value) return <span className="text-gray-400 text-xs">—</span>
    const lower = String(value).toLowerCase()
    const styles = {
      present: 'bg-green-50 text-green-700 border-green-200',
      absent:  'bg-red-50 text-red-600 border-red-200',
      late:    'bg-amber-50 text-amber-700 border-amber-200',
      holiday: 'bg-blue-50 text-blue-600 border-blue-200',
    }
    const cls = styles[lower] || 'bg-gray-50 text-gray-600 border-gray-200'
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ${cls}`}>
        {value}
      </span>
    )
  }

  /* ─── Columns ────────────────────────────────────────────────── */
  const columns = [
    {
      key: 'slNo', label: t('common.table.slNo') || 'Sl No',
      align: 'center', width: '60px',
      render: (value) => value,
    },
    {
      key: 'admno', label: 'Adm No',
      align: 'left', width: '100px',
      render: (value) => (
        <span className="font-medium text-blue-700">{value || '-'}</span>
      ),
    },
    {
      key: 'studentname', label: 'Student Name',
      align: 'left',
      render: (value) => value || '-',
    },
    {
      key: 'standard', label: 'Standard',
      align: 'center', width: '100px',
      render: (value) => value || '-',
    },
    {
      key: 'division', label: 'Division',
      align: 'center', width: '90px',
      render: (value) => value || '-',
    },
    {
      key: 'date', label: 'Date',
      align: 'center', width: '110px',
      render: (value) => value || '-',
    },
    {
      key: 'attendanceStatus', label: 'Status',
      align: 'center', width: '110px',
      render: (value) => <AttendanceBadge value={value} />,
    },
    {
      key: 'inTime', label: 'In Time',
      align: 'center', width: '90px',
      render: (value) => (
        <span className="font-medium text-indigo-700">{value || '-'}</span>
      ),
    },
    {
      key: 'outTime', label: 'Out Time',
      align: 'center', width: '90px',
      render: (value) => (
        <span className="font-medium text-purple-700">{value || '-'}</span>
      ),
    },
    {
      key: 'remarks', label: 'Remarks',
      align: 'left', width: '150px',
      render: (value) => value || '-',
    },
  ]

  /* ─── Export ─────────────────────────────────────────────────── */
  const exportColumns = columns
    .filter((col) => visibleColumnKeys.includes(col.key))
    .map((col) => ({
      key: col.key, label: col.label, align: col.align || 'left',
      width: Math.round(parseInt(col.width || 140) / 7) || 14,
    }))

  const getExportOptions = () => ({
    fileName: 'Student_Attendance_By_Date_Report',
    title: 'Student Wise Attendance Report By Date',
    subtitle: `Date: ${filters.date || 'All'}${filters.accYear ? ` | Academic Year: ${filters.accYear}` : ''}${filters.admno ? ` | Adm No: ${filters.admno}` : ''}`,
    columns: exportColumns, data: processedData, theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!processedData.length) return showToast.error('No data to export')
    exportGenericToExcel(getExportOptions())
  }
  const handleExportPdf = () => {
    if (!processedData.length) return showToast.error('No data to export')
    exportGenericToPdf({ ...getExportOptions(), orientation: 'landscape' })
  }
  const handleExportCsv = () => {
    if (!processedData.length) return showToast.error('No data to export')
    exportGenericToCsv(getExportOptions())
  }

  /* ─── Render ─────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={appMenus}
        pageTitle={t('apps.students') || 'Students'}
        subTitle="Student Wise Attendance Report By Date"
        actionButtons={[
          {
            label: t('common.actions.refresh') || 'Refresh',
            onClick: handleRefresh,
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            ),
          },
        ]}
        rightSideActionButtons={[
          ...(processedData.length > 0 ? [{
            label: 'Export Report', variant: 'primary',
            icon: (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              </svg>
            ),
            dropdown: [
              {
                label: 'Excel (.xlsx)',
                icon: (
                  <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth={2} />
                    <path d="M3 9h18M3 15h18M9 3v18" strokeWidth={2} />
                  </svg>
                ),
                onClick: handleExportExcel,
              },
              {
                label: 'PDF (.pdf)',
                icon: (
                  <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeWidth={2} />
                    <polyline points="14 2 14 8 20 8" strokeWidth={2} />
                  </svg>
                ),
                onClick: handleExportPdf,
              },
              {
                label: 'CSV (.csv)',
                icon: (
                  <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" strokeWidth={2} />
                    <polyline points="7 10 12 15 17 10" strokeWidth={2} />
                    <line x1="12" y1="15" x2="12" y2="3" strokeWidth={2} />
                  </svg>
                ),
                onClick: handleExportCsv,
              },
            ],
          }] : []),
        ]}
      />

      {/* ── Filters ── */}
      <StudentAttendanceByDateFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        onClearFilters={handleClearFilters}
        recordCount={reportData.length}
        loading={loading}
      />

      {/* ── Summary Cards ── */}
      {processedData.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mx-2 mb-2">
          {[
            { label: 'Total',   value: summary.total,   color: 'text-gray-700',   bg: 'bg-white' },
            { label: 'Present', value: summary.present, color: 'text-green-700',  bg: 'bg-green-50' },
            { label: 'Absent',  value: summary.absent,  color: 'text-red-600',    bg: 'bg-red-50' },
            { label: 'Late',    value: summary.late,    color: 'text-amber-700',  bg: 'bg-amber-50' },
          ].map((card) => (
            <div
              key={card.label}
              className={`${card.bg} border border-gray-200 rounded p-2 flex items-center justify-between`}
            >
              <span className="text-xs font-medium text-gray-500">{card.label}</span>
              <span className={`text-lg font-bold ${card.color}`}>{card.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Table ── */}
      <div>
        <ContentTable
          columns={columns}
          data={processedData}
          actions={[]}
          loading={loading}
          emptyMessage="No attendance records found"
          maxHeight="56vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </div>
  )
}

export default StudentAttendanceByDateReport