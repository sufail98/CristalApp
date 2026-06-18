import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Navbar from '../../../../Common/Navbar'
import { apps } from '../../../../../utils/menuData'
import PayableVoucherReportFilter from './PayableVoucherReportFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const BRANCH_ID = 1

const toISODate = (d) => d.toISOString().split('T')[0]
const _today          = new Date()
const initialFromDate = toISODate(new Date(_today.getFullYear(), _today.getMonth(), 1))
const initialToDate   = toISODate(_today)

const PayableVoucherReport = () => {
  const location = useLocation()
  const { t } = useTranslation()
  const { userData } = useSelector((state) => state.auth)

  const { canView, message } = usePermission('payable-voucher')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const accountsApp = apps.find((app) => app.url === '/accounts')
  const appMenus    = accountsApp?.menus || []

  if (!canView) return <NoAccess message={message.view} />

  /* ─── State ─────────────────────────────────────────────────── */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading]       = useState(false)

  const [filters, setFilters] = useState({
    fromdate:     initialToDate,
    todate:       initialToDate,
    ledgerid:     'All',
    costcentreid: null,
    paymentmode:  'All',
    branchid:     BRANCH_ID,
    userId:       String(userData?.id || '1'),
  })

  const defaultVisibleColumns = [
    'Sl NO', 'Voucher Date', 'Voucher No', 'A/C Ledger',
    'Narration', 'Bill Amount', 'Paid Amount', 'Balance', 'Done By', 'Cost Centre',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisibleColumns)

  /* ─── Build payload ─────────────────────────────────────────── */
  const buildPayload = (f) => ({
    fromdate:     f.fromdate    || initialFromDate,
    todate:       f.todate      || initialToDate,
    branchid:     Number(BRANCH_ID),
    ledgerid:     f.ledgerid    || 'All',
    costcentreid: null,
    paymentmode:  f.paymentmode || 'All',
    userId:       String(userData?.id || '1'),
  })

  /* ─── Fetch ─────────────────────────────────────────────────── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const res     = await axiosInstance.post('/payable-voucher-report', buildPayload(currentFilters))
      const rawData = res.data?.data || res.data || []
      setReportData(Array.isArray(rawData) ? rawData : [])
    } catch (err) {
      console.error('Error fetching payable voucher report:', err)
      showToast.error('Failed to load payable voucher report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchReport() }, [])

  /* ─── Data & totals ─────────────────────────────────────────── */
  const processedData = useMemo(() => reportData, [reportData])

  const footerData = useMemo(() => ({
    'Bill Amount': reportData.reduce((acc, item) => acc + parseFloat(item['Bill Amount'] || 0), 0),
    'Paid Amount': reportData.reduce((acc, item) => acc + parseFloat(item['Paid Amount'] || 0), 0),
    'Balance':     reportData.reduce((acc, item) => acc + parseFloat(item['Balance']     || 0), 0),
  }), [reportData])

  /* ─── Handlers ──────────────────────────────────────────────── */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = {
      fromdate: initialFromDate, todate: initialToDate,
      ledgerid: 'All', costcentreid: null, paymentmode: 'All',
      branchid: BRANCH_ID, userId: String(userData?.id || '1'),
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
      key: 'Sl NO', label: t('common.table.slNo') || 'Sl No',
      align: 'center', width: '80px',
      render: (value) => value,
    },
    {
      key: 'Voucher Date', label: 'Voucher Date',
      align: 'center', width: '120px',
      render: (value) => value || '-',
    },
    {
      key: 'Voucher No', label: 'Voucher No',
      align: 'left', width: '120px',
      render: (value) => value || '-',
    },
    {
      key: 'A/C Ledger', label: 'A/C Ledger',
      align: 'left',
      render: (value) => value || '-',
    },
    {
      key: 'Narration', label: 'Narration',
      align: 'left',
      render: (value) => value || '',
    },
    {
      key: 'Bill Amount', label: 'Bill Amount',
      align: 'right', width: '130px',
      render: (value) => (
        <span className="text-blue-700 font-medium">
          {formatAmount(value)}
        </span>
      ),
    },
    {
      key: 'Paid Amount', label: 'Paid Amount',
      align: 'right', width: '130px',
      render: (value) => (
        <span className="text-green-600 font-medium">
          {formatAmount(value)}
        </span>
      ),
    },
    {
      key: 'Balance', label: 'Balance',
      align: 'right', width: '130px',
      render: (value) => {
        const num = parseFloat(value || 0)
        return (
          <span className={num < 0 ? 'text-red-600 font-medium' : 'text-gray-800 font-medium'}>
            {formatAmount(value)}
          </span>
        )
      },
    },
    {
      key: 'Done By', label: 'Done By',
      align: 'left', width: '120px',
      render: (value) => value || '-',
    },
    // {
    //   key: 'Cost Centre', label: 'Cost Centre',
    //   align: 'left', width: '120px',
    //   render: (value) => value || '-',
    // },
  ]

  /* ─── Export ────────────────────────────────────────────────── */
  const exportColumns = columns
    .filter((col) => visibleColumnKeys.includes(col.key))
    .map((col) => ({
      key: col.key, label: col.label, align: col.align || 'left',
      width: Math.round(parseInt(col.width || 140) / 7) || 14,
    }))

  const getExportOptions = () => ({
    fileName: 'Payable_Voucher_Report',
    title: 'Payable Voucher Report',
    subtitle: `From ${filters.fromdate} To ${filters.todate}`,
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
        pageTitle={t('apps.accounts') || 'Accounts'}
        subTitle="Payable Voucher Report"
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

      <PayableVoucherReportFilter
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
          emptyMessage="No payable voucher report data found"
          footerData={footerData}
          maxHeight="56vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </div>
  )
}

export default PayableVoucherReport