import React, { useState, useMemo, useEffect } from 'react'
import Navbar from '../../../Common/Navbar'
import ContentTable from '../../../Common/LayOut/ContentTable'
import FeesPaidListFilter from './FeesPaidListFilter'
import { useTranslation } from 'react-i18next'
import apps from '../../../../utils/menuData'
import { useLocation } from 'react-router-dom'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { useSelector } from 'react-redux'
import useReportExport from '../../../../hooks/useReportExport'

import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

/* ─── true when viewport < 768 px ─── */
const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && window.innerWidth < 768
  )
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])
  return isMobile
}

/* ─────────────────────────────────────────────
   Mobile card for a single paid-fee row
───────────────────────────────────────────── */
const PaidCard = ({ item }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-3">
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="flex-shrink-0 w-7 h-7 rounded-full bg-green-50 text-green-700 text-xs font-semibold flex items-center justify-center border border-green-100">
          {item.slNo}
        </span>
        <p className="font-semibold text-gray-900 text-sm leading-tight truncate">
          {item.VoucherNo || item.ReceiptNo || '—'}
        </p>
      </div>
      <span
        className={`flex-shrink-0 text-xs font-bold px-2 py-0.5 rounded-full ${
          item.Canceled
            ? 'bg-red-100 text-red-700'
            : parseFloat(item.PaidAmount) >= parseFloat(item.DueAmount)
            ? 'bg-green-100 text-green-700'
            : 'bg-yellow-100 text-yellow-700'
        }`}
      >
        {item.Canceled
          ? 'Cancelled'
          : parseFloat(item.PaidAmount) >= parseFloat(item.DueAmount)
          ? 'Paid'
          : 'Partial'}
      </span>
    </div>

    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      <CardField label="Date"      value={item.Date ? new Date(item.Date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'} />
      <CardField label="Fee Month" value={item.FeeMonth || item.feeMonth} />
      <CardField label="Fee Head"  value={item.LedgerName || item.ledgerName} />
      <CardField label="Cash/Bank" value={item.CashBank || item.cashBank} />
      <CardField label="Due"       value={`₹ ${parseFloat(item.DueAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`} />
      <CardField label="Paid"      value={`₹ ${parseFloat(item.PaidAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`} />
      <CardField label="Discount"  value={`₹ ${parseFloat(item.Discount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`} />
      <CardField label="Balance"   value={`₹ ${parseFloat(item.Balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`} />
    </div>
  </div>
)

const CardField = ({ label, value }) => (
  <div className="flex flex-col">
    <span className="text-gray-400 font-medium uppercase tracking-wide" style={{ fontSize: '10px' }}>
      {label}
    </span>
    <span className="text-gray-700 font-medium truncate">{value || '—'}</span>
  </div>
)

const MobileFooter = ({ totalDue, totalPaid, totalBalance }) => (
  <div className="sticky bottom-0 bg-white border-t border-gray-200 shadow-md px-4 py-3">
    <div className="flex items-center justify-between text-xs">
      <div className="flex flex-col items-center">
        <span className="text-gray-500">Total Due</span>
        <span className="font-bold text-gray-800">₹{totalDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
      </div>
      <div className="flex flex-col items-center">
        <span className="text-gray-500">Total Paid</span>
        <span className="font-bold text-green-700">₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
      </div>
      <div className="flex flex-col items-center">
        <span className="text-gray-500">Balance</span>
        <span className="font-bold text-red-600">₹{totalBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
      </div>
    </div>
  </div>
)

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
const FeesPaidList = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const feesApp = apps.find((a) => a.url === '/fees')
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport()
  const isMobile = useIsMobile()

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission('feesPaidList')

  const [paidList,     setPaidList]     = useState([])
  const [studentInfo,  setStudentInfo]  = useState(null)
  const [loading,      setLoading]      = useState(false)
  const [hasGenerated, setHasGenerated] = useState(false)
  const [errors,       setErrors]       = useState({})

  const [filters, setFilters] = useState({
    accYear: '',
    admno:   '',
  })

  /* ── active list with slNo ── */
  const activeList = useMemo(
    () => paidList.map((item, index) => ({ ...item, slNo: index + 1 })),
    [paidList]
  )

  /* ── generate report ── */
  const generateReport = async (currentFilters) => {
    const resolvedFilters =
      currentFilters &&
      typeof currentFilters === 'object' &&
      !currentFilters.nativeEvent &&
      currentFilters.accYear !== undefined
        ? currentFilters
        : filters

    const newErrors = {}
    if (!resolvedFilters.accYear)       newErrors.accYear = 'Please select Academic Year'
    if (!resolvedFilters.admno?.trim()) newErrors.admno   = 'Please select a student'
    if (Object.keys(newErrors).length) {
      setErrors(newErrors)
      return
    }
    setErrors({})

    try {
      setLoading(true)
      setHasGenerated(true)

      console.log("FILTERS SENT 👉", resolvedFilters);

      const res = await axiosInstance.post('get-paid-byaccyearandadmno', {
        accyear: resolvedFilters.accYear,
        admno:   resolvedFilters.admno.trim().toUpperCase(),
        userId:  null, 
      })
      console.log("FILTER RESPONSE 👉", res.data);
      

      const data = res?.data?.data || res?.data || {}

      if (Array.isArray(data)) {
        setPaidList(data)
        setStudentInfo(null)
      } else {
        setPaidList(data.fees || data.payments || data.paid_list || [])
        setStudentInfo(data.student || data.student_profile?.[0] || null)
      }

      const count = Array.isArray(data)
        ? data.length
        : (data.fees || data.payments || data.paid_list || []).length

      if (count === 0) {
        showToast.info('No payment records found for this student')
      } else {
        showToast.success(`${count} record(s) found`)
      }
    } catch (err) {
      console.error('Error fetching fees paid list:', err)
      showToast.error(err?.response?.data?.message || 'Failed to fetch fees paid list')
      setPaidList([])
      setStudentInfo(null)
    } finally {
      setLoading(false)
    }
  }

  /* ── footer totals ── */
  const footerData = useMemo(() => {
    const sum = (key) => activeList.reduce((acc, item) => acc + parseFloat(item[key] || 0), 0)
    return {
      DueAmount:  sum('DueAmount'),
      PaidAmount: sum('PaidAmount'),
      Discount:   sum('Discount'),
      Balance:    sum('Balance'),
    }
  }, [activeList])

  /* ── filter handlers ── */
  const handleFilterChange = (fieldName, value) => {
    setFilters((prev) => ({ ...prev, [fieldName]: value }))
    if (errors[fieldName]) setErrors((prev) => ({ ...prev, [fieldName]: '' }))
  }

  const handleClearFilters = () => {
    setFilters({ accYear: '', admno: '' })
    setErrors({})
    setPaidList([])
    setStudentInfo(null)
    setHasGenerated(false)
  }

  /* ── desktop columns ── */
  const columns = [
    { key: 'slNo',       label: 'Sl No',       align: 'center', width: '60px'  },
    { key: 'VoucherNo',  label: 'Receipt No',   align: 'left',   width: '120px',
      render: (v, row) => v || row.ReceiptNo || '—' },
    { key: 'Date',       label: 'Date',         align: 'center', width: '110px',
      render: (v) => v ? new Date(v).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—' },
    { key: 'FeeMonth',   label: 'Fee Month',    align: 'left',   width: '120px',
      render: (v, row) => v || row.feeMonth || '—' },
    { key: 'LedgerName', label: 'Fee Head',     align: 'left',   width: '160px',
      render: (v, row) => v || row.ledgerName || '—' },
    { key: 'DueAmount',  label: 'Due Amount',   align: 'right',  width: '110px',
      render: (v) => parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }) },
    { key: 'PaidAmount', label: 'Paid Amount',  align: 'right',  width: '110px',
      render: (v) => parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }) },
    { key: 'Discount',   label: 'Discount',     align: 'right',  width: '100px',
      render: (v) => parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }) },
    { key: 'Balance',    label: 'Balance',      align: 'right',  width: '100px',
      render: (v) => parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 }) },
    { key: 'CashBank',   label: 'Cash/Bank',    align: 'left',   width: '120px',
      render: (v, row) => v || row.cashBank || '—' },
    { key: 'PaidStatus', label: 'Status',       align: 'center', width: '90px',
      render: (_, row) => {
        if (row.Canceled) return <span className="text-xs font-semibold text-red-600">Cancelled</span>
        const paid = parseFloat(row.PaidAmount || 0)
        const due  = parseFloat(row.DueAmount  || 0)
        if (paid >= due && due > 0) return <span className="text-xs font-semibold text-green-600">Paid</span>
        if (paid > 0)               return <span className="text-xs font-semibold text-yellow-600">Partial</span>
        return                             <span className="text-xs font-semibold text-red-500">Unpaid</span>
      },
    },
  ]

  /* ── export columns ── */
  const exportColumns = [
    { key: 'slNo',       label: 'Sl No',       align: 'center', width: 6  },
    { key: 'VoucherNo',  label: 'Receipt No',  align: 'left',   width: 14 },
    { key: 'Date',       label: 'Date',        align: 'center', width: 12 },
    { key: 'FeeMonth',   label: 'Fee Month',   align: 'left',   width: 14 },
    { key: 'LedgerName', label: 'Fee Head',    align: 'left',   width: 20 },
    { key: 'DueAmount',  label: 'Due Amount',  align: 'right',  width: 14, type: 'currency' },
    { key: 'PaidAmount', label: 'Paid Amount', align: 'right',  width: 14, type: 'currency' },
    { key: 'Discount',   label: 'Discount',    align: 'right',  width: 12, type: 'currency' },
    { key: 'Balance',    label: 'Balance',     align: 'right',  width: 12, type: 'currency' },
    { key: 'CashBank',   label: 'Cash/Bank',   align: 'left',   width: 14 },
  ]

  const getExportOptions = () => ({
    fileName: `Fees_Paid_List_${filters.admno}_${filters.accYear}`,
    title: 'Fees Paid List',
    subtitle: `Adm No: ${filters.admno} | Academic Year: ${filters.accYear}${studentInfo ? ` | Student: ${studentInfo.Name || studentInfo.name || ''}` : ''}`,
    columns: exportColumns,
    data: activeList,
    footer: {
      label:      'Total',
      DueAmount:  footerData.DueAmount,
      PaidAmount: footerData.PaidAmount,
      Discount:   footerData.Discount,
      Balance:    footerData.Balance,
    },
    theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!activeList.length) return showToast.error('No data to export')
    exportGenericToExcel(getExportOptions())
  }
  const handleExportPdf = () => {
    if (!activeList.length) return showToast.error('No data to export')
    exportGenericToPdf({ ...getExportOptions(), orientation: 'landscape' })
  }
  const handleExportCsv = () => {
    if (!activeList.length) return showToast.error('No data to export')
    exportGenericToCsv(getExportOptions())
  }

  const tableMaxHeight = isMobile ? undefined : '60vh'

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  /* ── render ── */
  return (
    <div className="min-h-screen bg-gray-50 md:overflow-hidden overflow-y-auto">
      <Navbar
        menus={menus}
        pageTitle={t('apps.fees')}
        appIcon={feesApp?.icon}
        subTitle="Fees Paid List"
        actionButtons={[
          ...(hasGenerated && activeList.length > 0
            ? [
                {
                  label: 'Export Report',
                  variant: 'primary',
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
                        <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <path d="M3 9h18M3 15h18M9 3v18" />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: 'PDF (.pdf)',
                      icon: (
                        <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: 'CSV (.csv)',
                      icon: (
                        <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                      ),
                      onClick: handleExportCsv,
                    },
                  ],
                },
              ]
            : []),
          {
            label: t('common.actions.refresh') || 'Refresh',
            onClick: generateReport,
            disabled: loading || !filters.accYear || !filters.admno,
            variant: 'outline',
            icon: (
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            ),
          },
        ]}
      />

      <FeesPaidListFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        onGenerateReport={generateReport}
        recordCount={activeList.length}
        generating={loading}
        errors={errors}
      />

      {/* Student info strip — desktop */}
      {studentInfo && (
        <div className="hidden md:flex flex-wrap gap-6 px-4 py-2 mx-2 bg-blue-50 border border-blue-100 rounded text-xs text-blue-800">
          <span><span className="font-semibold">Name:</span> {studentInfo.Name || studentInfo.name || '—'}</span>
          <span><span className="font-semibold">Class:</span> {studentInfo.Standard || studentInfo.standard || '—'} {studentInfo.Division || ''}</span>
          <span><span className="font-semibold">Adm No:</span> {studentInfo.AdmNo || studentInfo.adm_no || filters.admno}</span>
          <span><span className="font-semibold">Year:</span> {filters.accYear}</span>
        </div>
      )}

      {/* ══ DESKTOP TABLE ══ */}
      <div className="hidden md:block">
        <ContentTable
          columns={columns}
          data={activeList}
          loading={loading}
          maxHeight={tableMaxHeight}
          emptyMessage={
            hasGenerated
              ? 'No payment records found for this student'
              : 'Enter Admission Number and click "Generate Report" to view paid fees'
          }
          footerData={activeList.length > 0 ? footerData : null}
        />
      </div>

      {/* ══ MOBILE CARD VIEW ══ */}
      <div className="block md:hidden pb-20">
        {/* Student info strip — mobile */}
        {studentInfo && (
          <div className="mx-3 mt-3 px-3 py-2 bg-blue-50 border border-blue-100 rounded text-xs text-blue-800 space-y-1">
            <p><span className="font-semibold">Name:</span> {studentInfo.Name || studentInfo.name || '—'}</p>
            <p><span className="font-semibold">Class:</span> {studentInfo.Standard || '—'} {studentInfo.Division || ''}</p>
          </div>
        )}

        {loading ? (
          <div className="px-3 pt-3 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse space-y-3">
                <div className="flex justify-between">
                  <div className="flex gap-2 items-center">
                    <div className="w-7 h-7 rounded-full bg-gray-200" />
                    <div className="h-4 w-36 bg-gray-200 rounded" />
                  </div>
                  <div className="h-4 w-16 bg-gray-200 rounded" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((m) => (
                    <div key={m} className="space-y-1">
                      <div className="h-2.5 w-12 bg-gray-100 rounded" />
                      <div className="h-3.5 w-24 bg-gray-200 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : activeList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-sm text-gray-500 font-medium">
              {hasGenerated
                ? 'No payment records found for this student'
                : 'Enter Admission Number and click "Generate Report" to view paid fees'}
            </p>
          </div>
        ) : (
          <>
            <div className="px-3 pt-3 pb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {activeList.length} record{activeList.length !== 1 ? 's' : ''}
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
                {filters.admno}
              </span>
            </div>
            <div className="px-3 space-y-3">
              {activeList.map((item) => (
                <PaidCard key={item.FeePaymentDetailsId ?? item.slNo} item={item} />
              ))}
            </div>
          </>
        )}

        {activeList.length > 0 && !loading && (
          <MobileFooter
            totalDue={footerData.DueAmount}
            totalPaid={footerData.PaidAmount}
            totalBalance={footerData.Balance}
          />
        )}
      </div>
    </div>
  )
}

export default FeesPaidList