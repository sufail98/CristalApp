import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Navbar from '../../../../Common/Navbar'
import { apps } from '../../../../../utils/menuData'
import AccountGroupReportFilter from './AccountGroupReportFilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

const BRANCH_ID = 1

const AccountGroupReport = () => {
  const location = useLocation()

  const { menus = [] } = location.state || {}

  const { t } = useTranslation()

  const { canView, message } =
    usePermission('accountGroupReport')

  const {
    exportGenericToExcel,
    exportGenericToPdf,
    exportGenericToCsv,
  } = useReportExport()

  const accountsApp = apps.find(
    (app) => app.url === '/accounts'
  )

  const appMenus = accountsApp?.menus || []

  if (!canView)
    return <NoAccess message={message.view} />

  const [reportData, setReportData] = useState([])

  const [loading, setLoading] = useState(false)

  /* ================= DEFAULT DATES ================= */

  const getTodayDate = () =>
    new Date().toISOString().split('T')[0]

  const [filters, setFilters] = useState({
    fromDate: getTodayDate(),
    toDate: getTodayDate(),
    currencyId: '',
  })

  const defaultVisibleColumns = [
    '_slNo',
    'GroupName',
    'opening',
    'debit',
    'credit',
  ]

  const [visibleColumnKeys, setVisibleColumnKeys] =
    useState(defaultVisibleColumns)

  /* ================= BUILD PAYLOAD ================= */

  const buildPayload = (currentFilters) => ({
    fromDate: currentFilters.fromDate || getTodayDate(),
    toDate: currentFilters.toDate || getTodayDate(),
    branchId: Number(BRANCH_ID),
    currencyId: Number(currentFilters.currencyId),
  })

  /* ================= FETCH DATA ================= */

  const fetchReport = async (currentFilters = filters) => {
    if (!currentFilters.currencyId) return

    try {
      setLoading(true)

      const payload = buildPayload(currentFilters)

      const res = await axiosInstance.post(
        '/account-group-report',
        payload
      )

      const rawData = res.data?.data || res.data || []

      setReportData(Array.isArray(rawData) ? rawData : [])
    } catch (err) {
      console.error('Error fetching account group report:', err)
      showToast.error('Failed to load account group report')
      setReportData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport()
  }, [])

  /* ================= PROCESSED DATA ================= */

  const processedData = useMemo(() => {
    return reportData.map((item, idx) => ({
      ...item,
      _slNo: idx + 1,
    }))
  }, [reportData])

  /* ================= FOOTER TOTALS ================= */

  const footerData = useMemo(() => {
    const sum = (key) =>
      reportData.reduce(
        (acc, item) => acc + parseFloat(item[key] || 0),
        0
      )

    return {
      debit: sum('debit'),
      credit: sum('credit'),
    }
  }, [reportData])

  /* ================= FILTER HANDLERS ================= */

  const handleFilterChange = (fieldName, value) => {
    setFilters((prev) => {
      const updated = { ...prev, [fieldName]: value }

      if (fieldName === 'currencyId' && value && !prev.currencyId) {
        fetchReport(updated)
      }

      return updated
    })
  }

  const handleSearch = () => fetchReport(filters)

  const handleClearFilters = () => {
    const clearedFilters = {
      fromDate: getTodayDate(),
      toDate: getTodayDate(),
      currencyId: '',
    }
    setFilters(clearedFilters)
    fetchReport(clearedFilters)
  }

  const handleRefresh = () => fetchReport(filters)

  /* ================= FORMAT HELPERS ================= */

  const formatAmount = (value) => {
    const num = parseFloat(value || 0)
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  // Colour based on signed `op` field: positive = Cr (green), negative = Dr (red)
  const getOpColor = (value) => {
    const num = parseFloat(value || 0)
    if (num > 0) return 'text-green-700 font-medium'
    if (num < 0) return 'text-red-700 font-medium'
    return 'text-gray-600'
  }

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    {
      key: '_slNo',
      label: t('common.table.slNo') || 'Sl No',
      align: 'center',
      width: '80px',
      render: (value) => value,
    },

    {
      key: 'GroupName',
      label:
        t('menus.accountGroupPage.table.accountGroupName') ||
        'Account Group Name',
      align: 'left',
      render: (value) => value || '-',
    },

    {
      key: 'opening',
      label: 'Opening Balance',
      align: 'right',
      width: '160px',
      // `value` = formatted string e.g. "240.000000 Cr"
      // `row.op` = signed numeric e.g. "-240.000000" used for colour
      render: (value, row) => (
        <span className={getOpColor(row?.op)}>
          {value || '0.00'}
        </span>
      ),
    },

    {
      key: 'debit',
      label: 'Debit',
      align: 'right',
      width: '130px',
      render: (value) => (
        <span className="text-red-700 font-medium">
          {formatAmount(value)}
        </span>
      ),
    },

    {
      key: 'credit',
      label: 'Credit',
      align: 'right',
      width: '130px',
      render: (value) => (
        <span className="text-green-700 font-medium">
          {formatAmount(value)}
        </span>
      ),
    },
  ]

  /* ================= EXPORT ================= */

  const exportColumns = columns
    .filter((col) => visibleColumnKeys.includes(col.key))
    .map((col) => ({
      key: col.key,
      label: col.label,
      align: col.align || 'left',
      width: Math.round(parseInt(col.width || 140) / 7) || 14,
    }))

  const getExportOptions = () => ({
    fileName: 'Account_Group_Report',
    title: 'Account Group Report',
    subtitle: `From ${filters.fromDate} To ${filters.toDate}`,
    columns: exportColumns,
    data: processedData,
    theme: 'professional',
  })

  const handleExportExcel = () => {
    if (!processedData.length)
      return showToast.error('No data to export')
    exportGenericToExcel(getExportOptions())
  }

  const handleExportPdf = () => {
    if (!processedData.length)
      return showToast.error('No data to export')
    exportGenericToPdf({
      ...getExportOptions(),
      orientation: 'landscape',
    })
  }

  const handleExportCsv = () => {
    if (!processedData.length)
      return showToast.error('No data to export')
    exportGenericToCsv(getExportOptions())
  }

  /* ================= RENDER ================= */

  return (
    <div className="min-h-screen overflow-auto bg-gray-50">
      <Navbar
        menus={appMenus}
        pageTitle={t('apps.accounts') || 'Accounts'}
        subTitle="Account Group Report"
        actionButtons={[
          {
            label: t('common.actions.refresh') || 'Refresh',
            onClick: handleRefresh,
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
        rightSideActionButtons={[
          ...(processedData.length > 0
            ? [
                {
                  label: 'Export Report',
                  variant: 'primary',
                  icon: (
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                      />
                    </svg>
                  ),
                  dropdown: [
                    {
                      label: 'Excel (.xlsx)',
                      icon: (
                        <svg
                          className="w-4 h-4 text-emerald-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth={2} />
                          <path d="M3 9h18M3 15h18M9 3v18" strokeWidth={2} />
                        </svg>
                      ),
                      onClick: handleExportExcel,
                    },
                    {
                      label: 'PDF (.pdf)',
                      icon: (
                        <svg
                          className="w-4 h-4 text-red-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"
                            strokeWidth={2}
                          />
                          <polyline points="14 2 14 8 20 8" strokeWidth={2} />
                        </svg>
                      ),
                      onClick: handleExportPdf,
                    },
                    {
                      label: 'CSV (.csv)',
                      icon: (
                        <svg
                          className="w-4 h-4 text-blue-500"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"
                            strokeWidth={2}
                          />
                          <polyline points="7 10 12 15 17 10" strokeWidth={2} />
                          <line x1="12" y1="15" x2="12" y2="3" strokeWidth={2} />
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

      <AccountGroupReportFilter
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
          emptyMessage="No account group report data found"
          footerData={footerData}
          maxHeight="56vh"
          onVisibleColumnsChange={setVisibleColumnKeys}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </div>
  )
}

export default AccountGroupReport