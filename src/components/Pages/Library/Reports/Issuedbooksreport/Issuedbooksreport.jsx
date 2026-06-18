import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Navbar from '../../../../Common/Navbar'
import { apps } from '../../../../../utils/menuData'
import IssuedBooksFilter from './IssuedBooksFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const IssuedBooksReport = () => {
  const { t } = useTranslation()
  const { userData } = useSelector((state) => state.auth)

  const { canView, message } = usePermission('issued-books-report')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const studentsApp = apps.find((app) => app.url === '/students/dashboard')
  const appMenus = studentsApp?.menus || []

  if (!canView) return <NoAccess message={message.view} />

  /* ─── State ─────────────────────────────────────────────────── */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading]       = useState(false)

  const [filters, setFilters] = useState({
    BookNo:    '',
    BookTitle: '',
    AuthorId:  '',
  })

  const defaultVisibleColumns = [
    'slNo', 'BookNo', 'BookId', 'BookTitle', 'AuthorId', 'CategoryId', 'userId',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisibleColumns)

  /* ─── Build payload ─────────────────────────────────────────── */
  // Matches the API payload from the screenshot:
  // { "BookNo": "BOOK-001", "BookId": 1, "BookTitle": "...", "AuthorId": null, "CategoryId": null, "userId": "admin" }
  const buildPayload = (f) => ({
    BookNo:     f.BookNo    || null,
    BookId:     f.BookId    ? Number(f.BookId)    : null,
    BookTitle:  f.BookTitle || null,
    AuthorId:   f.AuthorId  ? Number(f.AuthorId)  : null,
    CategoryId: f.CategoryId ? Number(f.CategoryId) : null,
    userId:     userData?.userId || userData?.id || 'admin',
  })

  /* ─── Fetch ─────────────────────────────────────────────────── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const res     = await axiosInstance.post('/issued-books-report', buildPayload(currentFilters))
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
      console.error('Error fetching issued books:', err)
      showToast.error('Failed to load issued books report')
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
const processedData = useMemo(
  () =>
    reportData.map((item, index) => ({
      ...item,
      slNo: index + 1,
    })),
  [reportData]
)

  /* ─── Handlers ──────────────────────────────────────────────── */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = { BookNo: '', BookTitle: '', AuthorId: '' }
    setFilters(cleared)
    fetchReport(cleared)
  }

  const handleRefresh = () => fetchReport(filters)

  /* ─── Columns ───────────────────────────────────────────────── */
const columns = [
  {
    key: 'slNo',
    label: 'Sl No',
    align: 'center',
    width: '80px',
  },
  {
    key: 'IssueNo',
    label: 'Issue No',
    align: 'left',
    width: '120px',
  },
  {
    key: 'BookNo',
    label: 'Book No',
    align: 'left',
    width: '120px',
  },
  {
    key: 'BookTitle',
    label: 'Book Title',
    align: 'left',
    width: '220px',
  },
  {
    key: 'IssueType',
    label: 'Issue Type',
    align: 'center',
    width: '120px',
  },
  {
    key: 'IssuedTo',
    label: 'Issued To',
    align: 'center',
    width: '120px',
  },
  {
    key: 'IssueDate',
    label: 'Issue Date',
    align: 'center',
    width: '140px',
    render: (value) =>
      value
        ? new Date(value).toLocaleDateString('en-GB')
        : '-',
  },
  {
    key: 'ReturnDate',
    label: 'Return Date',
    align: 'center',
    width: '140px',
    render: (value) =>
      value
        ? new Date(value).toLocaleDateString('en-GB')
        : '-',
  },
  {
    key: 'Status',
    label: 'Status',
    align: 'center',
    width: '120px',
    render: (value) => (
      <span
        className={`inline-flex items-center px-2 py-1 rounded text-xs font-semibold ${
          value
            ? 'bg-green-100 text-green-700'
            : 'bg-red-100 text-red-700'
        }`}
      >
        {value ? 'Active' : 'Inactive'}
      </span>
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
    fileName: 'Issued_Books_Report',
    title: 'Issued Books Report',
    subtitle: [
      filters.BookNo    ? `Book No: ${filters.BookNo}`     : '',
      filters.BookTitle ? `Title: ${filters.BookTitle}`    : '',
      filters.AuthorId  ? `Author ID: ${filters.AuthorId}` : '',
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
        subTitle="Issued Books Report"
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

      <IssuedBooksFilter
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
          emptyMessage="No issued books found"
          maxHeight="56vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </div>
  )
}

export default IssuedBooksReport