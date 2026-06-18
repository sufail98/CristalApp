import React, { useState, useMemo, useEffect } from 'react'
import Navbar from '../../../../Common/Navbar'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import FeeReportFilter from './FeeReportFilter'
import { useTranslation } from 'react-i18next'
import apps from '../../../../../utils/menuData'
import { useLocation, useNavigate } from 'react-router-dom'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { FaEye, FaFileExport } from 'react-icons/fa'
import { useSelector } from 'react-redux'
import useReportExport from '../../../../../hooks/useReportExport'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

/* ─── true when viewport < 768 px (md breakpoint) ─── */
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
   Mobile-only card for a single student row
───────────────────────────────────────────── */
const StudentCard = ({ item }) => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 space-y-3">
    <div className="flex items-start justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold flex items-center justify-center border border-blue-100">
          {item.slNo}
        </span>
        <p className="font-semibold text-gray-900 text-sm leading-tight truncate">
          {item.Name}
        </p>
      </div>
      <span className="flex-shrink-0 text-sm font-bold text-gray-900 tabular-nums">
        ₹{parseFloat(item.Amount || 0).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}
      </span>
    </div>
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
      <CardField label="Adm No"   value={item.AdmNo}    />
      <CardField label="Mobile"   value={item.MobileNo} />
      <CardField label="Class"    value={item.Standard} />
      <CardField label="Division" value={item.Division} />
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

const MobileFooter = ({ total }) => (
  <div className="sticky bottom-0 bg-white border-t border-gray-200 shadow-md px-4 py-3 flex items-center justify-between">
    <span className="text-sm font-semibold text-gray-600">Total Amount</span>
    <span className="text-base font-bold text-gray-900 tabular-nums">
      ₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </span>
  </div>
)

/* ─────────────────────────────────────────────
   Main component
───────────────────────────────────────────── */
const FeeReport = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const feesApp = apps.find((a) => a.url === '/fees')
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport()
  const isMobile = useIsMobile()

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission('feeReport')

  const [reportData, setReportData] = useState({ paid: [], pending: [] })
  const [loading, setLoading] = useState(false)
  const [hasGenerated, setHasGenerated] = useState(false)
  const branchData = useSelector((state) => state.branch.branchData)

  const [filters, setFilters] = useState({
    accYear: '',
    standardId: '',
    divisionId: '',
    feeMonthId: '',
    criteria: '',
    checkAmnt: '',
    listType: 'pending',
  })

  /* ── active list ── */
  const activeList = useMemo(() => {
    const raw = filters.listType === 'paid' ? reportData.paid : reportData.pending
    return raw.map((item, index) => ({ ...item, slNo: index + 1 }))
  }, [reportData, filters.listType])

  /* ── generate report ── */
  const generateReport = async (currentFilters) => {
    console.log('Generate button clicked')
    const resolvedFilters =
      currentFilters &&
      typeof currentFilters === 'object' &&
      !currentFilters.nativeEvent &&
      currentFilters.accYear !== undefined
        ? currentFilters
        : filters

    if (!resolvedFilters.accYear) {
      showToast.error('Please select Academic Year')
      return
    }

    try {
      setLoading(true)
      setHasGenerated(true)

      const payload = {
        AccYear:    resolvedFilters.accYear,
        StandardId: resolvedFilters.standardId ? Number(resolvedFilters.standardId) : null,
        DivisionId: resolvedFilters.divisionId ? Number(resolvedFilters.divisionId) : null,
        FeeMonthId: resolvedFilters.feeMonthId ? Number(resolvedFilters.feeMonthId) : null,
        Criteria:   resolvedFilters.criteria   || null,
        CheckAmnt:  resolvedFilters.checkAmnt  ? parseFloat(resolvedFilters.checkAmnt) : null,
        userId:     null,
      }
      console.log('Payload sent to API:', payload)

      const res  = await axiosInstance.post('fee-payment-pending-paid-list', payload)
      console.log(res.data)

      const data = res.data?.data || res.data || {}
      const paid    = Array.isArray(data.paid)    ? data.paid    : []
      const pending = Array.isArray(data.pending) ? data.pending : []

      setReportData({ paid, pending })

      const total = paid.length + pending.length
      if (total === 0) {
        showToast.info('No records found for the selected criteria')
      } else {
        showToast.success(`${paid.length} paid, ${pending.length} pending record(s) found`)
      }
    } catch (err) {
      console.error('Error generating report:', err)
      showToast.error(err?.response?.data?.message || 'Failed to generate report')
      setReportData({ paid: [], pending: [] })
    } finally {
      setLoading(false)
    }
  }

  /* ── footer totals ── */
  const footerData = useMemo(() => {
    const sum = (key) => activeList.reduce((acc, item) => acc + parseFloat(item[key] || 0), 0)
    return { Amount: sum('Amount') }
  }, [activeList])

  /* ── filter handlers ── */
  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value }
    setFilters(updatedFilters)
    if (fieldName !== 'listType' && hasGenerated && updatedFilters.accYear) {
      generateReport(updatedFilters)
    }
  }

  const handleClearFilters = () => {
    setFilters({
      accYear: '', standardId: '', divisionId: '',
      feeMonthId: '', criteria: '', checkAmnt: '', listType: 'pending',
    })
    setReportData({ paid: [], pending: [] })
    setHasGenerated(false)
  }

  /* ── desktop columns (unchanged) ── */
  const columns = [
    { key: 'slNo',     label: 'Sl No',         align: 'center', width: '80px'  },
    { key: 'AdmNo',    label: 'Admission No',   align: 'left',   width: '150px' },
    { key: 'Name',     label: 'Student Name',   align: 'left',   width: '200px' },
    { key: 'Standard', label: 'Class',          align: 'center', width: '200px' },
    { key: 'Division', label: 'Division',       align: 'center', width: '240px' },
    { key: 'MobileNo', label: 'Mobile No',      align: 'left',   width: '240px' },
    {
      key: 'Amount',
      label: 'Amount',
      align: 'right',
      width: '120px',
      render: (value) =>
        parseFloat(value || 0).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
    },
  ]

  /* ── export ── */
  const exportColumns = [
    { key: 'slNo',     label: 'Sl No',         align: 'center', width: 8  },
    { key: 'AdmNo',    label: 'Admission No',   align: 'left',   width: 14 },
    { key: 'Name',     label: 'Student Name',   align: 'left',   width: 20 },
    { key: 'Standard', label: 'Class',          align: 'center', width: 12 },
    { key: 'Division', label: 'Division',       align: 'center', width: 12 },
    { key: 'MobileNo', label: 'Mobile No',      align: 'left',   width: 14 },
    { key: 'Amount',   label: 'Amount',         align: 'right',  width: 14, type: 'currency' },
  ]

  const getExportOptions = () => ({
    fileName: `Fee_Report_${filters.listType}_${filters.accYear}`,
    title: 'Fee Report',
    subtitle: `Type: ${filters.listType === 'paid' ? 'Paid' : 'Pending'} | Academic Year: ${filters.accYear}`,
    columns: exportColumns,
    data: activeList,
    footer: { label: 'Total', Amount: footerData.Amount },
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

  /* ─────────────────────────────────────────────────────────────────
     maxHeight:
       Mobile  → undefined → ContentTable grows naturally;
                              page scrolls, filter is reachable
       Desktop → '60vh'    → internal table scroll (unchanged)
  ───────────────────────────────────────────────────────────────── */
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
        subTitle="Fee Pending Report"
        rightSideActionButtons={[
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
            disabled: loading || !filters.accYear,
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

      <FeeReportFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        onGenerateReport={generateReport}
        paidCount={reportData.paid.length}
        pendingCount={reportData.pending.length}
        generating={loading}
      />

      {/* ══════════ DESKTOP TABLE (hidden on mobile) ══════════ */}
      <div className="hidden md:block">
        <ContentTable
          columns={columns}
          data={activeList}
          loading={loading}
          maxHeight={tableMaxHeight}
          emptyMessage={
            hasGenerated
              ? 'No records found for the selected criteria'
              : 'Select filters and click "Generate Report" to view data'
          }
          footerData={activeList.length > 0 ? footerData : null}
        />
      </div>

      {/* ══════════ MOBILE CARD VIEW (hidden on desktop) ══════════ */}
      <div className="block md:hidden pb-20">
        {loading ? (
          <div className="px-3 pt-3 space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse space-y-3">
                <div className="flex justify-between">
                  <div className="flex gap-2 items-center">
                    <div className="w-7 h-7 rounded-full bg-gray-200" />
                    <div className="h-4 w-36 bg-gray-200 rounded" />
                  </div>
                  <div className="h-4 w-20 bg-gray-200 rounded" />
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
                ? 'No records found for the selected criteria'
                : 'Select filters and click "Generate Report" to view data'}
            </p>
          </div>
        ) : (
          <>
            <div className="px-3 pt-3 pb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                {activeList.length} record{activeList.length !== 1 ? 's' : ''}
              </span>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                filters.listType === 'paid'
                  ? 'bg-green-50 text-green-700 border border-green-200'
                  : 'bg-orange-50 text-orange-700 border border-orange-200'
              }`}>
                {filters.listType === 'paid' ? 'Paid' : 'Pending'}
              </span>
            </div>
            <div className="px-3 space-y-3">
              {activeList.map((item) => (
                <StudentCard key={item.AdmNo ?? item.slNo} item={item} />
              ))}
            </div>
          </>
        )}

        {activeList.length > 0 && !loading && (
          <MobileFooter total={footerData.Amount} />
        )}
      </div>
    </div>
  )
}

export default FeeReport