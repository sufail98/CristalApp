import React, { useEffect, useState, useMemo } from 'react'
import Navbar from '../../../Common/Navbar'
import ContentTable from '../../../Common/LayOut/ContentTable'
import FeeCollectionFilter from './FeeCollectionFilter'
import { useTranslation } from 'react-i18next'
import apps from '../../../../utils/menuData'
import { useLocation, useNavigate } from 'react-router-dom'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { FaEdit } from 'react-icons/fa'
import Swal from 'sweetalert2'
import { useSelector } from 'react-redux'
import useReportExport from '../../../../hooks/useReportExport'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

/* ─── tiny hook: true when viewport < 768 px (md breakpoint) ─── */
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

const FeeCollectionList = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const feesApp = apps.find((a) => a.url === '/fees')
  const USER_ID = useSelector((state) => state.auth.userData.id)
  const isMobile = useIsMobile()

  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport()


  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('feePaymentReport')

  const [feePayments, setFeePayments] = useState([])
  const [loading, setLoading] = useState(false)
  const [viewMode, setViewMode] = useState('condensed')

  const getTodayDate = () => new Date().toISOString().split('T')[0]

  const [filters, setFilters] = useState({
    admissionNo: '',
    studentName: '',
    receiptNo: '',
    accYear: '',
    className: '',
    division: '',
    cashBank: '',
    fromDate: getTodayDate(),
    toDate: getTodayDate(),
  })

  const buildPayload = (currentFilters, currentViewMode) => ({
    AccYear:     currentFilters.accYear || '',
    FromDate:    currentFilters.fromDate || '',
    ToDate:      currentFilters.toDate || '',
    Condensed:   currentViewMode === 'condensed'    ? 'Condensed'    : '',
    Detailed:    currentViewMode === 'detailed'     ? 'Detailed'     : '',
    VeryDetailed:currentViewMode === 'very Detailed'? 'Very Detailed': '',
    userId:      null,
    CashBank:    currentFilters.cashBank ? String(currentFilters.cashBank) : '',
    AdmNo:       currentFilters.admissionNo?.trim() || '',
    Standard:    currentFilters.className ? Number(currentFilters.className) : '',
    Division:    currentFilters.division  ? Number(currentFilters.division)  : '',
    Name:        currentFilters.studentName?.trim() || '',
    ReceiptNo:   currentFilters.receiptNo?.trim() || '',
  })

  const fetchFeePayments = async (
    currentFilters = filters,
    currentViewMode = viewMode
  ) => {
    try {
      setLoading(true)
      const payload = buildPayload(currentFilters, currentViewMode)
      const res = await axiosInstance.post('fee-collection-grid', payload)
      const rawData = res.data?.data || res.data || []
      setFeePayments(rawData)
    } catch (err) {
      console.error('Error fetching fee payments:', err)
      showToast.error('Failed to load fee payments')
      setFeePayments([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchFeePayments() }, [])

  /* ================= GROUP + FLATTEN DATA ================= */
  const processedData = useMemo(() => {
    const seen = new Set()
    const lastIndexMap = {}
    feePayments.forEach((item, idx) => {
      lastIndexMap[item.FeePaymentMasterId] = idx
    })

    return feePayments.map((item, idx) => {
      const key = item.FeePaymentMasterId
      const isFirst = !seen.has(key)
      const isLast  = lastIndexMap[key] === idx
      if (isFirst) seen.add(key)

      return {
        ...item,
        slNo:       idx + 1,
        _isFirst:   isFirst,
        _isGroupLast: isLast,
        InvoiceNo:  isFirst ? item.InvoiceNo  : '',
        Admno:      isFirst ? item.Admno       : '',
        Name:       isFirst ? item.Name        : '',
        FDate:      isFirst ? item.FDate       : '',
        Class:      isFirst ? item.Class       : '',
        chashBank:  isFirst ? item.LedgerName  : '',
        AccYear:    isFirst ? item.AccYear     : '',
        LedgerName: isFirst ? item.LedgerName  : '',
        FeeMonth:   isFirst ? item.FeeMonth    : '',
      }
    })
  }, [feePayments])

  /* ================= FOOTER TOTALS ================= */
  const footerData = useMemo(() => {
    const sum = (key) =>
      feePayments.reduce((acc, item) => acc + parseFloat(item[key] || 0), 0)
    return {
      PaidAmount:  sum('PaidAmount'),
      TotalAmount: sum('TotalAmount'),
      Balance:     sum('Balance'),
      Discount:    sum('Discount'),
    }
  }, [feePayments])

  /* ================= FILTER HANDLERS ================= */
  const handleFilterChange = (fieldName, value) => {
    const updatedFilters = { ...filters, [fieldName]: value }
    setFilters(updatedFilters)
    fetchFeePayments(updatedFilters, viewMode)
  }

  const handleViewModeChange = (newViewMode) => {
    setViewMode(newViewMode)
    fetchFeePayments(filters, newViewMode)
  }

  const handleClearFilters = () => {
    const clearedFilters = {
      admissionNo: '', studentName: '', receiptNo: '', accYear: '',
      className: '', division: '', cashBank: '',
      fromDate: getTodayDate(), toDate: getTodayDate(),
    }
    setFilters(clearedFilters)
    fetchFeePayments(clearedFilters, viewMode)
  }

  const handleRefresh = () => fetchFeePayments(filters, viewMode)

  const handleNew = () =>
    navigate('/fees/registration/fees-collection', { state: { menus } })

  const handleEdit = (row) =>
    navigate(
      `/fees/registration/fees-collection/edit/${row.FeePaymentMasterId}`,
      { state: { menus, editData: row } }
    )

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title') || 'Are you sure?',
      text: `Delete Fee Collection #${row.VoucherNo}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: t('common.actions.delete') || 'Delete',
      cancelButtonText: t('common.actions.cancel') || 'Cancel',
    })
    if (!result.isConfirmed) return
    try {
      setLoading(true)
      await axiosInstance.get(`paymentmaster-delete/${row.FeePaymentMasterId}`)
      showToast.success('Fee collection deleted successfully')
      await fetchFeePayments(filters, viewMode)
    } catch (err) {
      showToast.error(err?.response?.data?.message || 'Delete failed')
    } finally {
      setLoading(false)
    }
  }

  const fmt = (value) =>
    parseFloat(value || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  /* ================= TABLE COLUMNS ================= */
  const columnsCondensed = [
    { key: 'slNo',        label: 'Sl No',        align: 'center', width: '80px',  render: (v) => v },
    { key: 'InvoiceNo',   label: 'Receipt No',   align: 'left',   width: '120px', render: (v) => v || '' },
    { key: 'FDate',       label: 'Date',         align: 'center', width: '150px', render: (v) => v || '' },
    { key: 'Admno',       label: 'Admission No', align: 'left',   width: '120px', render: (v) => v || '' },
    { key: 'Name',        label: 'Student Name', align: 'left',   width: '130px', render: (v) => v || '' },
    { key: 'Class',       label: 'Class',        align: 'left',   width: '100px', render: (v) => v || '' },
    { key: 'LedgerName',  label: 'Cash/Bank',    align: 'left',   width: '100px', render: (v) => v || '' },
    { key: 'TotalAmount', label: 'Total',        align: 'right',  width: '150px', render: fmt },
    { key: 'PaidAmount',  label: 'Paid',         align: 'right',  width: '150px', render: fmt },
    { key: 'Balance',     label: 'Balance',      align: 'right',  width: '150px', render: fmt },
  ]

  const columnsDetailed = [
    { key: 'slNo',        label: 'Sl No',        align: 'center', width: '70px',  render: (v) => v },
    { key: 'InvoiceNo',   label: 'Receipt No',   align: 'left',   width: '120px', render: (v) => v || '' },
    { key: 'Admno',       label: 'Admission No', align: 'left',   width: '120px', render: (v) => v || '' },
    { key: 'Name',        label: 'Student Name', align: 'left',   width: '180px', render: (v) => v || '' },
    { key: 'FDate',       label: 'Date',         align: 'center', width: '100px', render: (v) => v || '' },
    { key: 'Class',       label: 'Class',        align: 'left',   width: '90px',  render: (v) => v || '' },
    { key: 'LedgerName',  label: 'Cash/Bank',    align: 'left',   width: '120px', render: (v) => v || '' },
    { key: 'FeeMonth',    label: 'Fee Month',    align: 'left',   width: '120px', render: (v) => v || '' },
    { key: 'DueAmount',   label: 'Due Amount',   align: 'right',  width: '160px', render: fmt },
    { key: 'PaidAmount',  label: 'Paid Amount',  align: 'right',  width: '140px', render: fmt },
    { key: 'Balance',     label: 'Balance',      align: 'right',  width: '120px', render: fmt },
  ]

  const columnsVeryDetailed = [
    { key: 'slNo',        label: 'Sl No',        align: 'center', width: '80px',  render: (v) => v },
    { key: 'InvoiceNo',   label: 'Receipt No',   align: 'left',   width: '110px', render: (v) => v || '' },
    { key: 'Admno',       label: 'Admission No', align: 'left',   width: '130px', render: (v) => v || '' },
    { key: 'Name',        label: 'Student Name', align: 'left',   width: '170px', render: (v) => v || '' },
    { key: 'FDate',       label: 'Date',         align: 'center', width: '120px', render: (v) => v || '' },
    { key: 'Class',       label: 'Class',        align: 'left',   width: '90px',  render: (v) => v || '' },
    { key: 'LedgerName',  label: 'Cash/Bank',    align: 'left',   width: '100px', render: (v) => v || '' },
    { key: 'FeeMonth',    label: 'Fee Month',    align: 'left',   width: '120px', render: (v) => v || '' },
    { key: 'FeeHead',     label: 'Fee Head',     align: 'left',   width: '120px', render: (v) => v || '-' },
    { key: 'DueAmount',   label: 'Due Amount',   align: 'left',   width: '120px', render: fmt },
    { key: 'PaidAmount',  label: 'Paid Amount',  align: 'left',   width: '120px', render: fmt },
    { key: 'Balance',     label: 'Balance',      align: 'left',   width: '100px', render: fmt },
  ]

  const columnsMap = {
    condensed:       columnsCondensed,
    detailed:        columnsDetailed,
    'very Detailed': columnsVeryDetailed,
  }

  /* ================= EXPORT ================= */
  const exportColumnsMap = {
    condensed: [
      { key: 'slNo',        label: 'Sl No',        align: 'center', width: 8 },
      { key: 'InvoiceNo',   label: 'Receipt No',   align: 'left',   width: 14 },
      { key: 'FDate',       label: 'Date',         align: 'center', width: 12 },
      { key: 'Admno',       label: 'Admission No', align: 'left',   width: 14 },
      { key: 'Name',        label: 'Student Name', align: 'left',   width: 20 },
      { key: 'Class',       label: 'Class',        align: 'left',   width: 10 },
      { key: 'LedgerName',  label: 'Cash/Bank',    align: 'left',   width: 14 },
      { key: 'TotalAmount', label: 'Total',        align: 'right',  width: 14, type: 'currency' },
      { key: 'PaidAmount',  label: 'Paid',         align: 'right',  width: 14, type: 'currency' },
      { key: 'Balance',     label: 'Balance',      align: 'right',  width: 14, type: 'currency' },
    ],
    detailed: [
      { key: 'slNo',        label: 'Sl No',        align: 'center', width: 8 },
      { key: 'InvoiceNo',   label: 'Receipt No',   align: 'left',   width: 14 },
      { key: 'Admno',       label: 'Admission No', align: 'left',   width: 14 },
      { key: 'Name',        label: 'Student Name', align: 'left',   width: 20 },
      { key: 'FDate',       label: 'Date',         align: 'center', width: 12 },
      { key: 'Class',       label: 'Class',        align: 'left',   width: 10 },
      { key: 'LedgerName',  label: 'Cash/Bank',    align: 'left',   width: 14 },
      { key: 'FeeMonth',    label: 'Fee Month',    align: 'left',   width: 14 },
      { key: 'DueAmount',   label: 'Due Amount',   align: 'right',  width: 14, type: 'currency' },
      { key: 'PaidAmount',  label: 'Paid Amount',  align: 'right',  width: 14, type: 'currency' },
      { key: 'Balance',     label: 'Balance',      align: 'right',  width: 14, type: 'currency' },
    ],
    'very Detailed': [
      { key: 'slNo',        label: 'Sl No',        align: 'center', width: 8 },
      { key: 'InvoiceNo',   label: 'Receipt No',   align: 'left',   width: 14 },
      { key: 'Admno',       label: 'Admission No', align: 'left',   width: 14 },
      { key: 'Name',        label: 'Student Name', align: 'left',   width: 20 },
      { key: 'FDate',       label: 'Date',         align: 'center', width: 12 },
      { key: 'Class',       label: 'Class',        align: 'left',   width: 10 },
      { key: 'LedgerName',  label: 'Cash/Bank',    align: 'left',   width: 14 },
      { key: 'FeeMonth',    label: 'Fee Month',    align: 'left',   width: 14 },
      { key: 'FeeHead',     label: 'Fee Head',     align: 'left',   width: 14 },
      { key: 'DueAmount',   label: 'Due Amount',   align: 'right',  width: 14, type: 'currency' },
      { key: 'PaidAmount',  label: 'Paid Amount',  align: 'right',  width: 14, type: 'currency' },
      { key: 'Balance',     label: 'Balance',      align: 'right',  width: 14, type: 'currency' },
    ],
  }

  const getExportOptions = () => ({
    fileName: `Fee_Collection_${viewMode}`,
    title: 'Fee Collection Report',
    subtitle: `View: ${viewMode}`,
    fromDate: filters.fromDate,
    toDate: filters.toDate,
    columns: exportColumnsMap[viewMode],
    data: processedData,
    footer: {
      label: 'Total',
      TotalAmount: footerData.TotalAmount,
      PaidAmount:  footerData.PaidAmount,
      Balance:     footerData.Balance,
    },
    theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!feePayments.length) return alert('No data to export')
    exportGenericToExcel(getExportOptions())
  }
  const handleExportPdf = () => {
    if (!feePayments.length) return alert('No data to export')
    exportGenericToPdf({ ...getExportOptions(), orientation: 'landscape' })
  }
  const handleExportCsv = () => {
    if (!feePayments.length) return alert('No data to export')
    exportGenericToCsv(getExportOptions())
  }

  /* ================= TABLE ACTIONS ================= */
  const resolvedActions = [
    ...(canEdit ? [{
      title: 'Edit',
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: handleEdit,
      width: '50px',
      label: <FaEdit size={16} />,
      render: (row) =>
        row._isFirst ? (
          <button
            className="text-yellow-600 hover:text-yellow-800"
            title="Edit"
            onClick={() => handleEdit(row)}
          >
            <FaEdit size={16} />
          </button>
        ) : null,
    }] : []),
  ]

  /* ─────────────────────────────────────────────────────────────────
     maxHeight logic:
       • Mobile  → undefined  →  ContentTable grows naturally;
                                  the *page* scrolls (filter is reachable)
       • Desktop → 'calc(100vh - 260px)'  → table scrolls internally
                                            (unchanged from original)
  ───────────────────────────────────────────────────────────────── */
  const tableMaxHeight = isMobile ? undefined : 'calc(100vh - 260px)'

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  /* ================= RENDER ================= */
  return (
    /* On mobile: overflow-y-auto lets the whole page scroll naturally.
       On desktop: the original viewport-height layout is preserved.      */
    <div className="min-h-screen bg-gray-50 md:overflow-hidden overflow-y-auto">
      <Navbar
  menus={menus}
  pageTitle={t('apps.fees')}
  appIcon={feesApp?.icon}
  subTitle="Fee Collection Report"
  actionButtons={[
    ...(canAdd ? [{
      label: t('common.actions.new') || 'New',
      onClick: handleNew,
      variant: 'primary',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      ),
    }] : []),
    {
      label: t('common.actions.refresh') || 'Refresh',
      onClick: handleRefresh,
      disabled: loading,
      variant: 'outline',
      icon: (
        <svg
          className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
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
    ...(feePayments.length > 0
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
        ]}
      />

      <FeeCollectionFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        recordCount={feePayments.length}
        loading={loading}
      />

      <div>
        <ContentTable
          columns={columnsMap[viewMode]}
          data={processedData}
          actions={resolvedActions}
          loading={loading}
          emptyMessage="No fee collections found"
          footerData={footerData}
          maxHeight={tableMaxHeight}
        />
      </div>
    </div>
  )
}

export default FeeCollectionList