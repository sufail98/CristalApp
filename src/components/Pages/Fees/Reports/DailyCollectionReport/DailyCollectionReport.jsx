import React, { useEffect, useState, useMemo, useRef } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Navbar from '../../../../Common/Navbar'
import { apps } from '../../../../../utils/menuData'
import DailyCollectionReportFilter from './DailyCollectionReportFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const BRANCH_ID = 1

const toISODate = (d) => d.toISOString().split('T')[0]
const initialFeeDate = toISODate(new Date())

const DailyCollectionReport = () => {
  const location = useLocation()
  const { t } = useTranslation()
  const { userData } = useSelector((state) => state.auth)

  const { canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('dailyCollectionReport')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const feesApp = apps.find((app) => app.url === '/fees') || apps.find((app) => app.url === '/accounts')
  const appMenus = feesApp?.menus || []

  /* ─── State ─────────────────────────────────────────────────── */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)

  const [filters, setFilters] = useState({
  standardid: null,
  divisionid: null,
  accyear: '',
  feedate: initialFeeDate,
  criteria: null,
  checkamnt: null,
  ledgerid: null,
  userId: String(userData?.id),
})

  const defaultVisibleColumns = [
    'SlNo', 'AdmNo', 'StudentName', 'Standard', 'Division',
    'LedgerName', 'Amount', 'PaymentMode', 'ReceiptNo',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisibleColumns)

  /* ─── Build payload ─────────────────────────────────────────── */
 const buildPayload = (f) => ({
  standardid: f.standardid != null ? Number(f.standardid) : null,
  divisionid: f.divisionid != null ? Number(f.divisionid) : null,
  accyear: f.accyear || '',
  feedate: f.feedate || initialFeeDate,
  criteria: f.criteria || null,
  checkamnt: f.checkamnt || null,
  ledgerid: f.ledgerid != null ? Number(f.ledgerid) : null,
  userId: String(userData?.id),
})

  /* ─── Fetch ─────────────────────────────────────────────────── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(
        '/feepaymentdailycollectionreport',
        buildPayload(currentFilters)
      )
      const rawData = res.data?.data || res.data || []
      setReportData(Array.isArray(rawData) ? rawData : [])
    } catch (err) {
      console.error('Error fetching daily collection report:', err)
      showToast.error('Failed to load daily collection report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  const hasAutoFetched = useRef(false)
  useEffect(() => {
    if (canView && !hasAutoFetched.current) {
      hasAutoFetched.current = true
      fetchReport()
    }
  }, [canView])

  /* ─── Data & totals ─────────────────────────────────────────── */
  const processedData = useMemo(
    () => reportData.map((item, idx) => ({ ...item, SlNo: idx + 1 })),
    [reportData]
  )

  const footerData = useMemo(() => ({
    Amount: reportData.reduce((acc, item) => acc + parseFloat(item.Amount || 0), 0),
  }), [reportData])

  /* ─── Handlers ──────────────────────────────────────────────── */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
  const cleared = {
    standardid: null,
    divisionid: null,
    accyear: filters.accyear, // keep accyear
    feedate: initialFeeDate,
    criteria: null,
    checkamnt: null,
    ledgerid: null,
    userId: String(userData?.id),
  }
  setFilters(cleared)
  fetchReport(cleared)
}

  const handleRefresh = () => fetchReport(filters)

  /* ─── Format helpers ────────────────────────────────────────── */
  const formatAmount = (value) =>
    parseFloat(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  /* ─── Columns ───────────────────────────────────────────────── */
  const columns = [
    {
      key: 'SlNo', label: 'Sl No',
      align: 'center', width: '60px',
      render: (value) => value,
    },
    {
      key: 'ReceiptNo', label: 'Receipt No',
      align: 'left', width: '110px',
      render: (value) => value || '-',
    },
    {
      key: 'ReceiptDate', label: 'Date',
      align: 'center', width: '110px',
      render: (value) => value || '-',
    },
    {
      key: 'AdmNo', label: 'Adm No',
      align: 'left', width: '100px',
      render: (value) => value || '-',
    },
    {
      key: 'StudentName', label: 'Student Name',
      align: 'left', width: '200px',
      render: (value) => value || '-',
    },
    {
      key: 'Standard', label: 'Standard',
      align: 'left', width: '110px',
      render: (value) => value || '-',
    },
    {
      key: 'Division', label: 'Division',
      align: 'left', width: '100px',
      render: (value) => value || '-',
    },
    {
      key: 'LedgerName', label: 'Fee Head',
      align: 'left', width: '180px',
      render: (value) => value || '-',
    },
    {
      key: 'PaymentMode', label: 'Payment Mode',
      align: 'left', width: '120px',
      render: (value) => value || '-',
    },
    {
      key: 'ChequeNo', label: 'Cheque No',
      align: 'left', width: '110px',
      render: (value) => value || '-',
    },
    {
      key: 'BankName', label: 'Bank',
      align: 'left', width: '140px',
      render: (value) => value || '-',
    },
    {
      key: 'Amount', label: 'Amount',
      align: 'right', width: '130px',
      render: (value) => (
        <span className="text-blue-700 font-medium">
          {formatAmount(value)}
        </span>
      ),
    },
    {
      key: 'Narration', label: 'Narration',
      align: 'left',
      render: (value) => value || '',
    },
    {
      key: 'DoneBy', label: 'Done By',
      align: 'left', width: '120px',
      render: (value) => value || '-',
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
    fileName: 'Daily_Collection_Report',
    title: 'Daily Collection Report',
    subtitle: `Date: ${filters.feedate}${filters.accyear ? ` | Year: ${filters.accyear}` : ''}`,
    columns: exportColumns,
    data: processedData,
    theme: 'professional',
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

  /* ─── Permission Loading ────────────────────────────────────── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  /* ─── Render ────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={appMenus}
        pageTitle={t('apps.fees') || 'Fees'}
        subTitle="Daily Collection Report"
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
                icon: (<svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" strokeWidth={2} /><path d="M3 9h18M3 15h18M9 3v18" strokeWidth={2} /></svg>),
                onClick: handleExportExcel,
              },
              {
                label: 'PDF (.pdf)',
                icon: (<svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" strokeWidth={2} /><polyline points="14 2 14 8 20 8" strokeWidth={2} /></svg>),
                onClick: handleExportPdf,
              },
              {
                label: 'CSV (.csv)',
                icon: (<svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" strokeWidth={2} /><polyline points="7 10 12 15 17 10" strokeWidth={2} /><line x1="12" y1="15" x2="12" y2="3" strokeWidth={2} /></svg>),
                onClick: handleExportCsv,
              },
            ],
          }] : []),
        ]}
      />

      <DailyCollectionReportFilter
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
          emptyMessage="No daily collection data found"
          footerData={footerData}
          maxHeight="56vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </div>
  )
}

export default DailyCollectionReport