import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Navbar from '../../../../Common/Navbar'
import { apps } from '../../../../../utils/menuData'
import StudentWiseLibraryHistoryFilter from './StudentWiseLibraryHistoryFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const StudentWiseLibraryHistory = () => {
  const { t } = useTranslation()
  const { userData } = useSelector((state) => state.auth)

  const { canView, message } = usePermission('student-wise-library-history')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const studentsApp = apps.find((app) => app.url === '/students/dashboard')
  const appMenus = studentsApp?.menus || []

  if (!canView) return <NoAccess message={message.view} />

  /* ─── State ─────────────────────────────────────────────────── */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading]       = useState(false)

  const today = new Date().toISOString().split('T')[0]
  const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
    .toISOString()
    .split('T')[0]

  const [filters, setFilters] = useState({
    Admno:    '',
    FromDate: today,
    ToDate:   today,
  })

  // ✅ Updated to match actual API response field names
  const defaultVisibleColumns = [
    'slNo', 'Admno', 'Name', 'BookCode', 'BookTitle', 'IssueDate', 'ReturnDate',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisibleColumns)

  /* ─── Build payload ─────────────────────────────────────────── */
  const buildPayload = (f) => ({
    Admno:    f.Admno    || null,
    FromDate: f.FromDate || null,
    ToDate:   f.ToDate   || null,
  })

  /* ─── Fetch ─────────────────────────────────────────────────── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const res     = await axiosInstance.post('/student-wise-library-history', buildPayload(currentFilters))
      const rawData = res.data?.data || res.data || []
      setReportData(Array.isArray(rawData) ? rawData : [])
    } catch (err) {
      const errData = err.response?.data
      if (
        err.response?.status === 404 &&
        errData?.status === false &&
        errData?.message?.toLowerCase().includes('no records')
      ) {
        setReportData([])
        return
      }
      console.error('Error fetching student wise library history:', err)
      showToast.error('Failed to load student wise library history')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  /* ─── Auto-fetch on mount ───────────────────────────────────── */
  useEffect(() => {
    fetchReport(filters)
  }, [])

  /* ─── Data ──────────────────────────────────────────────────── */
  const processedData = useMemo(() =>
    reportData.map((item, index) => ({ ...item, slNo: index + 1 })),
  [reportData])

  /* ─── Handlers ──────────────────────────────────────────────── */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = {
      Admno:    '',
      FromDate: firstOfMonth,
      ToDate:   today,
    }
    setFilters(cleared)
    fetchReport(cleared)
  }

  const handleRefresh = () => fetchReport(filters)

  const formatDate = (value) => {
  if (!value) return null
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

  /* ─── Columns ───────────────────────────────────────────────── */
  // ✅ All keys now match the API response field names exactly
  const columns = [
    {
      key: 'slNo', label: t('common.table.slNo') || 'Sl No',
      align: 'center', width: '80px',
      render: (value) => value,
    },
    {
      key: 'Admno', label: 'Adm No',
      align: 'left', width: '100px',
      render: (value) => (
        <span className="font-medium text-blue-700">{value || '-'}</span>
      ),
    },
    {
      key: 'Name', label: 'Student Name',
      align: 'left',
      render: (value) => value || '-',
    },
    {
      key: 'BookCode', label: 'Book Code',
      align: 'left',
      render: (value) => (
        <span className="font-medium text-gray-700">{value || '-'}</span>
      ),
    },
    {
      key: 'BookTitle', label: 'Book Title',
      align: 'left', width: '180px',
      render: (value) => value || '-',
    },
    {
  key: 'IssueDate', label: 'Issue Date',
  align: 'center', width: '110px',
  render: (value) => formatDate(value) || '-',
},
    {
  key: 'ReturnDate', label: 'Return Date',
  align: 'center', width: '110px',
  render: (value) => formatDate(value) ? (
    <span className="text-green-700 font-medium">{formatDate(value)}</span>
  ) : (
    <span className="text-amber-600 text-xs font-medium">Not Returned</span>
  ),
},
  ]

  /* ─── Export ────────────────────────────────────────────────── */
  const exportColumns = columns
    .filter((col) => visibleColumnKeys.includes(col.key))
    .map((col) => ({
      key: col.key, label: col.label, align: col.align || 'left',
      width: Math.round(parseInt(col.width || 140) / 7) || 14,
    }))

  const getExportOptions = () => ({
    fileName: 'Student_Wise_Library_History',
    title: 'Student Wise Library History',
    subtitle: [
      filters.FromDate ? `From: ${filters.FromDate}` : '',
      filters.ToDate   ? `To: ${filters.ToDate}`     : '',
      filters.Admno    ? `Adm No: ${filters.Admno}`  : '',
    ].filter(Boolean).join(' | '),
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

  /* ─── Render ────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={appMenus}
        pageTitle={t('apps.library') || 'Library'}
        subTitle="Student Wise Library History"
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

      <StudentWiseLibraryHistoryFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onSearch={handleSearch}
        onClearFilters={handleClearFilters}
        recordCount={reportData.length}
        loading={loading}
      />

      <div>
        <ContentTable
          columns={columns}
          data={processedData}
          actions={[]}
          loading={loading}
          emptyMessage="No library history records found"
          maxHeight="56vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </div>
  )
}

export default StudentWiseLibraryHistory