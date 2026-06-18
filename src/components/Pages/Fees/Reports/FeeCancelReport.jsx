import React, { useState, useMemo, useEffect } from 'react'
import Navbar from '../../../Common/Navbar'
import ContentTable from '../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import apps from '../../../../utils/menuData'
import { useLocation } from 'react-router-dom'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { FaFileExport, FaTrash } from 'react-icons/fa'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import useReportExport from '../../../../hooks/useReportExport'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

const FeeCancelReport = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const { t } = useTranslation()
  const feesApp = apps.find((a) => a.url === '/fees')
  const { exportGenericToExcel, exportGenericToPdf, exportGenericToCsv } = useReportExport()
  const userId = useSelector((state) => state.auth.userData?.id)

  const { canView, canDelete, message, loading: permLoading, fetched: permFetched } = usePermission('feeCancelReport')

  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)
  const branchData = useSelector((state) => state.branch.branchData)

  /* ================= FETCH ON MOUNT ================= */
  useEffect(() => {
    fetchCancelReport()
  }, [])
const BRANCH_ID = 1
  const fetchCancelReport = async () => {
    try {
      setLoading(true)
     const res = await axiosInstance.post(`fee-payment-cancel/show-by-branchId`, {
  branchId: BRANCH_ID,
  userId: String(userId),
})
      console.log(res);
      
      const data = Array.isArray(res.data?.data)
        ? res.data.data
        : Array.isArray(res.data)
        ? res.data
        : []
      setReportData(data)
      if (data.length === 0) {
        showToast.info('No cancelled fee records found')
      }
    } catch (err) {
      console.error('Error fetching cancel report:', err)
      showToast.error(err?.response?.data?.message || 'Failed to fetch cancel report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  /* ================= DELETE ================= */

const handleDelete = async (row) => {
  const id = row.FeeCancelId

  const result = await Swal.fire({
    title: 'Are you sure?',
    text: `You want to delete cancel record #${id}`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#3085d6',
    confirmButtonText: 'Yes, delete it!',
    cancelButtonText: 'Cancel'
  })

  if (!result.isConfirmed) return

  try {
    await axiosInstance.post(`fee-payment-cancel/delete`, {
  FeeCancelId: id,
  userId: String(userId),
})

    showToast.success('Record deleted successfully')

    setReportData((prev) =>
      prev.filter((item) => item.FeeCancelId !== id)
    )
  } catch (err) {
    console.error('Delete error:', err)

    Swal.fire({
      title: 'Error!',
      text: err?.response?.data?.message || 'Failed to delete record',
      icon: 'error'
    })
  }
}

  /* ================= ACTIVE LIST WITH Sl No ================= */
  const activeList = useMemo(
    () => reportData.map((item, index) => ({ ...item, slNo: index + 1 })),
    [reportData]
  )

  /* ================= FOOTER TOTALS ================= */
  const footerData = useMemo(() => {
    const sum = (key) =>
      activeList.reduce((acc, item) => acc + parseFloat(item[key] || 0), 0)
    return { Amount: sum('Amount') }
  }, [activeList])

  /* ================= TABLE COLUMNS ================= */
  // Keys mapped directly from API response fields:
  // AccYear | AdmNo | Amount | CreatedDate | CreatedUser | DivisionId
  // FeeCancelDate | FeeCancelId | FeeMonthId | FeePaymentDetailsId
  // LedgerId | ModifiedDate | ModifiedUser | StandardId | Status | branchId
  const columns = [
    { key: 'slNo',         label: 'Sl No',      align: 'center', width: '80px'  },
    { key: 'AdmNo',        label: 'Adm No',     align: 'left',   width: '150px' },
    { key: 'StudentName',        label: 'Student Name',     align: 'left',   width: '190px' },
    { key: 'AccYear',      label: 'Acc Year',   align: 'center', width: '110px' },
    { key: 'StandardName',   label: 'Standard',   align: 'center', width: '150px'  },
    { key: 'DivisionName',   label: 'Division',   align: 'center', width: '150px'  },
    { key: 'FeeMonthName',   label: 'Fee Month',  align: 'center', width: '100px' },
    { key: 'LedgerName',     label: 'Ledger',     align: 'center', width: '100px'  },
    {
      key: 'FeeCancelDate',
      label: 'Cancel Date',
      align: 'center',
      width: '170px',
      render: (value) =>
        value
          ? new Date(value).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '-',
    },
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

  /* ================= ROW ACTIONS ================= */
  const actions = [
  ...(canDelete ? [{
    label: 'Delete',
    icon: <FaTrash className="w-3.5 h-3.5" />,
    onClick: handleDelete,
    className: 'text-red-500 hover:text-red-700 hover:bg-red-50',
    title: 'Delete record',
  }] : []),
]

  /* ================= EXPORT OPTIONS & HANDLERS ================= */

  const exportColumnsForReport = [
    { key: 'slNo', label: 'Sl No', align: 'center', width: 8 },
    { key: 'AdmNo', label: 'Adm No', align: 'left', width: 14 },
    { key: 'StudentName', label: 'Student Name', align: 'left', width: 20 },
    { key: 'AccYear', label: 'Acc Year', align: 'center', width: 12 },
    { key: 'StandardName', label: 'Standard', align: 'center', width: 12 },
    { key: 'DivisionName', label: 'Division', align: 'center', width: 12 },
    { key: 'FeeMonthName', label: 'Fee Month', align: 'center', width: 12 },
    { key: 'FeeCancelDate', label: 'Cancel Date', align: 'center', width: 14 },
    { key: 'Amount', label: 'Amount', align: 'right', width: 14, type: 'currency' },
  ]

  const getExportOptions = () => ({
    fileName: `Fee_Cancellation_Report_${new Date().toISOString().split('T')[0]}`,
    title: 'Fee Cancellation Report',
    subtitle: 'Cancelled Fee Payments',
    columns: exportColumnsForReport,
    data: activeList,
    footer: {
      label: 'Total',
      Amount: footerData.Amount,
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

  /* ================= OLD EXPORT EXCEL CODE (REMOVED - using useReportExport instead) ================= */

  /* ================= RENDER ================= */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />
  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={menus}
        pageTitle={t('apps.fees')}
        appIcon={feesApp?.icon}
        subTitle="Fee Cancellation Report"
        actionButtons={[
          ...(activeList.length > 0
            ? [
                {
                  label: 'Export Report',
                  variant: 'primary',
                  icon: (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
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
            onClick: fetchCancelReport,
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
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
      />

      <div>
        <ContentTable
          columns={columns}
          data={activeList}
          loading={loading}
          maxHeight="70vh"
          emptyMessage="No cancelled fee records found"
          footerData={activeList.length > 0 ? footerData : null}
          actions={actions}
        />
      </div>
    </div>
  )
}

export default FeeCancelReport