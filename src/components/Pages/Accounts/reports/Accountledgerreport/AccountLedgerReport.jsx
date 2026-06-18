import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Navbar from '../../../../Common/Navbar'
import { apps } from '../../../../../utils/menuData'
import AccountLedgerReportFilter from './AccountLedgerReportFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const AccountLedgerReport = () => {
  const location = useLocation()
  const { t } = useTranslation()
  const { userData } = useSelector((state) => state.auth)
  const branchId = userData?.branchId
  const userId   = userData?.id

  const { canView, message } = usePermission('account-ledger-report')

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } =
    useReportExport()

  const accountsApp = apps.find((app) => app.url === '/accounts/dashboard')
  const appMenus = accountsApp?.menus || []

  if (!canView) return <NoAccess message={message.view} />

  /* ─── Helpers ────────────────────────────────────────────────── */
  const today     = new Date()
  const firstDay  = new Date(today.getFullYear(), today.getMonth(), 1)
    .toISOString().split('T')[0]
  const todayStr  = today.toISOString().split('T')[0]

  const formatCurrency = (value) => {
    if (value === null || value === undefined || value === '') return '-'
    const num = parseFloat(value)
    return isNaN(num) ? value : num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  /* ─── State ──────────────────────────────────────────────────── */
  const [reportData, setReportData] = useState([])
  const [loading, setLoading]       = useState(false)

  const [filters, setFilters] = useState({
    fromDate:   todayStr,
    toDate:     todayStr,
    ledgerName: null,
    currencyId: null,
    branchId:   branchId || null,
  })

  const defaultVisibleColumns = [
    'slNo', 'date', 'voucherType', 'voucherNo', 'particulars',
    'debit', 'credit', 'balance',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] = useState(defaultVisibleColumns)

  /* ─── Build payload ──────────────────────────────────────────── */
  // API: POST /account-ledger-report
  // Body: { "fromDate":"2026-01-01","toDate":"2026-01-31","branchId":1,"currencyId":1,"ledgerName":"Cash" }
  const buildPayload = (f) => ({
    fromDate:   f.fromDate   || null,
    toDate:     f.toDate     || null,
    branchId:   branchId     || null,
    currencyId: f.currencyId ? Number(f.currencyId) : null,
    ledgerName: f.ledgerName || null,
  })

  /* ─── Fetch ──────────────────────────────────────────────────── */
  const fetchReport = async (currentFilters = filters) => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(
        '/account-ledger-report',
        buildPayload(currentFilters)
      )
      // API shape: { status: 200, error: false, message: '...', data: [...] }
      const rawData = Array.isArray(res.data?.data) ? res.data.data : []
      setReportData(rawData)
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
      console.error('Error fetching account ledger report:', err)
      showToast.error('Failed to load account ledger report')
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

  /* ─── Totals ─────────────────────────────────────────────────── */
  const totals = useMemo(() => ({
    debit:  reportData.reduce((acc, r) => acc + parseFloat(r.debit  || 0), 0),
    credit: reportData.reduce((acc, r) => acc + parseFloat(r.credit || 0), 0),
  }), [reportData])

  const closingBalance = totals.debit - totals.credit

  /* ─── Handlers ───────────────────────────────────────────────── */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
    const cleared = {
      fromDate:   todayStr,
      toDate:     todayStr,
      ledgerName: null,
      currencyId: null,
      branchId:   branchId || null,
    }
    setFilters(cleared)
    fetchReport(cleared)
  }

  const handleRefresh = () => fetchReport(filters)

  /* ─── Balance indicator ──────────────────────────────────────── */
  const BalanceCell = ({ value }) => {
    if (value === null || value === undefined) return <span className="text-gray-400 text-xs">—</span>
    const num = parseFloat(value)
    const cls = num >= 0 ? 'text-green-700' : 'text-red-600'
    return (
      <span className={`font-medium ${cls}`}>
        {formatCurrency(Math.abs(num))} {num >= 0 ? 'Dr' : 'Cr'}
      </span>
    )
  }

  /* ─── Columns ────────────────────────────────────────────────── */
  const columns = [
    {
      key: 'slNo', label: t('common.table.slNo') || 'Sl No',
      align: 'center', width: '55px',
      render: (value) => value,
    },
    {
      key: 'date', label: 'Date',
      align: 'center', width: '110px',
      render: (value) => value || '-',
    },
    {
      key: 'voucherType', label: 'Voucher Type',
      align: 'left', width: '120px',
      render: (value) => value ? (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          {value}
        </span>
      ) : '-',
    },
    {
      key: 'voucherNo', label: 'Voucher No',
      align: 'left', width: '120px',
      render: (value) => (
        <span className="font-medium text-blue-700">{value || '-'}</span>
      ),
    },
    {
      key: 'particulars', label: 'Particulars',
      align: 'left',
      render: (value) => value || '-',
    },
    {
      key: 'debit', label: 'Debit',
      align: 'right', width: '120px',
      render: (value) => (
        <span className="font-medium text-red-600">
          {value ? formatCurrency(value) : '-'}
        </span>
      ),
    },
    {
      key: 'credit', label: 'Credit',
      align: 'right', width: '120px',
      render: (value) => (
        <span className="font-medium text-green-700">
          {value ? formatCurrency(value) : '-'}
        </span>
      ),
    },
    {
      key: 'balance', label: 'Balance',
      align: 'right', width: '130px',
      render: (value) => <BalanceCell value={value} />,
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
    fileName: 'Account_Ledger_Report',
    title: 'Account Ledger Report',
    subtitle: `Ledger: ${filters.ledgerName || 'All'} | Period: ${filters.fromDate || ''} to ${filters.toDate || ''}`,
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
        pageTitle={t('apps.accounts') || 'Accounts'}
        subTitle={`Account Ledger Report${filters.ledgerName ? ` — ${filters.ledgerName}` : ''}`}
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
      <AccountLedgerReportFilter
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
            { label: 'Total Transactions', value: () => processedData.length,               color: 'text-gray-700',  bg: 'bg-white' },
            { label: 'Total Debit',        value: () => formatCurrency(totals.debit),        color: 'text-red-600',   bg: 'bg-red-50' },
            { label: 'Total Credit',       value: () => formatCurrency(totals.credit),       color: 'text-green-700', bg: 'bg-green-50' },
            {
              label: 'Closing Balance',
              value: () => `${formatCurrency(Math.abs(closingBalance))} ${closingBalance >= 0 ? 'Dr' : 'Cr'}`,
              color: closingBalance >= 0 ? 'text-green-700' : 'text-red-600',
              bg: 'bg-blue-50',
            },
          ].map((card) => (
            <div
              key={card.label}
              className={`${card.bg} border border-gray-200 rounded p-2 flex items-center justify-between`}
            >
              <span className="text-xs font-medium text-gray-500">{card.label}</span>
              <span className={`text-sm font-bold ${card.color}`}>
                {card.value()}
              </span>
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
          emptyMessage="No ledger records found"
          footerData={{ debit: totals.debit, credit: totals.credit }}
          maxHeight="52vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>

      {/* ── Closing Balance Footer ── */}
      {processedData.length > 0 && (
        <div className="mx-2 mb-2 bg-white border border-gray-200 rounded px-4 py-2 flex justify-end gap-8 text-sm font-semibold">
          <span className="text-gray-500">Closing Balance:</span>
          <span className={closingBalance >= 0 ? 'text-green-700' : 'text-red-600'}>
            {formatCurrency(Math.abs(closingBalance))} {closingBalance >= 0 ? 'Dr' : 'Cr'}
          </span>
        </div>
      )}
    </div>
  )
}

export default AccountLedgerReport