import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Navbar from '../../../Common/Navbar'
import { apps } from '../../../../utils/menuData'
import IndividualStudentReportFilter from './Individualreportfilter'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import useReportExport from '../../../../hooks/useReportExport'

const IndividualStudentReport = () => {
  const location = useLocation()
  const { t } = useTranslation()
  const { userData } = useSelector((state) => state.auth)
  const branchId = userData?.branchId
  const userId   = userData?.id

  const { canView, message } = usePermission('individual-student-report')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const studentsApp = apps.find((app) => app.url === '/students/dashboard')
  const appMenus = studentsApp?.menus || []

  if (!canView) return <NoAccess message={message.view} />

  /* ─── State ─────────────────────────────────────────────────── */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading]       = useState(false)

  const [filters, setFilters] = useState({
    Admno:    '',
    AccYear:  '',
    Standard: null,
    Division: null,
    ExamTerm: null,
    ExamType: null,
    userId:   String(userData?.id || '1'),
  })

  const defaultVisibleColumns = [
    'slNo', 'admno', 'studentname', 'standard', 'division',
    'subjectname', 'examdate', 'te', 'ce', 'grade', 'absent',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisibleColumns)

  /* ─── Build payload ─────────────────────────────────────────── */
  // Matches the API: { "Admno": "ADM001","AccYear": "2025-2026","Standard": 13,
  //                    "Division": 5, "ExamTerm": 1, "ExamType": 2, "userId":"1" }
  const buildPayload = (f) => ({
    Admno:    f.Admno    || null,
    AccYear:  f.AccYear  || null,
    Standard: f.Standard ? Number(f.Standard) : null,
    Division: f.Division ? Number(f.Division) : null,
    ExamTerm: f.ExamTerm ? Number(f.ExamTerm) : null,
    ExamType: f.ExamType ? Number(f.ExamType) : null,
    userId:   String(userData?.id || '1'),
  })

  /* ─── Fetch ─────────────────────────────────────────────────── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const res     = await axiosInstance.post('/report/individual-student', buildPayload(currentFilters))
      const rawData = res.data?.data || res.data || []
      setReportData(Array.isArray(rawData) ? rawData : [])
    } catch (err) {
      // Backend returns 404 + { status: false, message: 'No records found' }
      // Treat this as an empty result, not a real error
      const errData = err.response?.data
      if (
        err.response?.status === 404 &&
        errData?.status === false &&
        errData?.message?.toLowerCase().includes('no records')
      ) {
        setReportData([])
        return
      }

      // Real errors still get reported
      console.error('Error fetching individual student report:', err)
      showToast.error('Failed to load individual student report')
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

  const footerData = useMemo(() => ({
    te: reportData.reduce((acc, item) => acc + parseFloat(item.te || 0), 0),
    ce: reportData.reduce((acc, item) => acc + parseFloat(item.ce || 0), 0),
  }), [reportData])

  /* ─── Handlers ──────────────────────────────────────────────── */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = {
      Admno: '', AccYear: '', Standard: null, Division: null,
      ExamTerm: null, ExamType: null,
      userId: String(userData?.id || '1'),
    }
    setFilters(cleared)
    fetchReport(cleared)
  }

  const handleRefresh = () => fetchReport(filters)

  /* ─── Columns ───────────────────────────────────────────────── */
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
      key: 'subjectname', label: 'Subject',
      align: 'left', width: '150px',
      render: (value) => value || '-',
    },
    {
      key: 'examdate', label: 'Exam Date',
      align: 'center', width: '110px',
      render: (value) => value || '-',
    },
    {
      key: 'te', label: 'TE',
      align: 'center', width: '70px',
      render: (value) => (
        <span className="font-medium text-indigo-700">
          {value !== null && value !== undefined ? value : '-'}
        </span>
      ),
    },
    {
      key: 'ce', label: 'CE',
      align: 'center', width: '70px',
      render: (value) => (
        <span className="font-medium text-purple-700">
          {value !== null && value !== undefined ? value : '-'}
        </span>
      ),
    },
    {
      key: 'grade', label: 'Grade',
      align: 'center', width: '70px',
      render: (value) => value ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
          {value}
        </span>
      ) : '-',
    },
    {
      key: 'absent', label: 'Absent',
      align: 'center', width: '75px',
      render: (value) => value ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
          Yes
        </span>
      ) : (
        <span className="text-gray-400 text-xs">—</span>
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
    fileName: 'Individual_Student_Report',
    title: 'Individual Student Report',
    subtitle: `Academic Year: ${filters.AccYear || 'All'}${filters.Admno ? ` | Adm No: ${filters.Admno}` : ''}`,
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
        pageTitle={t('apps.students') || 'Students'}
        subTitle="Individual Student Report"
        actionButtons={[
          {
            label: t('common.actions.refresh') || 'Refresh',
            onClick: handleRefresh, disabled: loading, variant: 'outline',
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

      <IndividualStudentReportFilter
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
          emptyMessage="No records found"
          footerData={footerData}
          maxHeight="56vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </div>
  )
}

export default IndividualStudentReport