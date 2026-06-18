import React, { useEffect, useState, useCallback } from 'react'
import Navbar from '../../../../Common/Navbar'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import { useTranslation } from 'react-i18next'
import apps from '../../../../../utils/menuData'
import { useLocation, useNavigate } from 'react-router-dom'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { FaEdit, FaTrash, FaEye } from 'react-icons/fa'
import Swal from 'sweetalert2'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import useReportExport from '../../../../../hooks/useReportExport'

/* ── outside component – created once ── */
const toISODate = (d) => d.toISOString().split('T')[0]
const _today = new Date()

const initialFromDate =  toISODate(_today)

const initialToDate = toISODate(_today)

const BRANCH_ID = 1

const ReceivableVoucherList = () => {
    const location = useLocation()

    const navigate = useNavigate()

    const { menus = [] } = location.state || {}

    const { t } = useTranslation()

    const appData = apps.find((a) => a.url === '/accounts')

    const [vouchers, setVouchers] = useState([])

    const [loading, setLoading] = useState(false)

    const [search, setSearch] = useState('')

    const [page, setPage] = useState(1)

    const [limit, setLimit] = useState(10)

    const [totalItems, setTotalItems] = useState(0)

    const [totalPages, setTotalPages] = useState(1)

    const [fromDate, setFromDate] = useState(initialToDate)

    const [toDate, setToDate] = useState(initialToDate)

    const {
        canAdd,
        canEdit,
        canDelete,
        canView,
        message,
        loading: permLoading,
        fetched: permFetched
    } = usePermission('receivable')

    const {
        exportGenericToExcel,
        exportGenericToPdf,
        exportGenericToCsv,
    } = useReportExport()

    const defaultVisibleColumns = [
        'SNo',
        'receivableNo',
        'voucherNo',
        'date',
        'partyName',
        'paymentMode',
        'totalTax',
        'totalAmount',
        'BillBalanceAmount',
    ]

    const [visibleColumnKeys, setVisibleColumnKeys] =
        useState(defaultVisibleColumns)

    /* ================= FETCH LIST ================= */

    const fetchVouchers = useCallback(
        async (pg, lmt, searchCode, fDate, tDate) => {
            try {
                setLoading(true)

                const isSearchMode =
                    (searchCode ?? '').trim().length > 0

                const res = await axiosInstance.post(
                    'receivable-vouchers',
                    {
                        fromDate: isSearchMode ? null : fDate,
                        toDate: isSearchMode ? null : tDate,
                        limits: lmt,
                        page: pg,
                        branchId: BRANCH_ID,
                        vouchercode: searchCode ?? '',
                    }
                )

                const payload = res.data ?? []

                const mapped = payload.map((item) => ({
                    ...item,
                    receivableMasterId:
                        item.ReceivableMasterId ||
                        item.receivableMasterId,
                }))

                setVouchers(mapped)

                setTotalItems(payload?.meta?.total ?? 0)

                setTotalPages(payload?.meta?.total_pages ?? 1)

            } catch (err) {
                console.error(
                    'Error fetching receivable vouchers:',
                    err
                )

                showToast.error(
                    'Failed to load receivable vouchers'
                )

            } finally {
                setLoading(false)
            }
        },
        []
    )

    useEffect(() => {
        fetchVouchers(
            page,
            limit,
            '',
            initialFromDate,
            initialToDate
        )
    }, [page, limit, search])

    /* ================= HANDLERS ================= */

    const handleFromDateChange = (val) => {
        setFromDate(val)

        setSearch('')

        setPage(1)

        fetchVouchers(1, limit, '', val, toDate)
    }

    const handleToDateChange = (val) => {
        setToDate(val)

        setSearch('')

        setPage(1)

        fetchVouchers(1, limit, '', fromDate, val)
    }

    const handleSearchChange = (val) => {
        setSearch(val)

        setPage(1)
    }

    const handlePageChange = (newPage) =>
        setPage(newPage)

    const handleItemsPerPageChange = (newLimit) => {
        setLimit(newLimit)

        setPage(1)
    }

    /* ================= NAVIGATION ================= */

    const handleNew = () =>
        navigate('/accounts/transactions/receivable', {
            state: { menus },
        })

    const handleEdit = (row) =>
        navigate(
            `/accounts/transactions/receivable/edit/${row.receivableMasterId}`,
            {
                state: { menus, editData: row },
            }
        )

    /* ================= DELETE ================= */

    const handleDelete = async (row) => {
        const result = await Swal.fire({
            title:
                t('common.confirm.title') ||
                'Are you sure?',

            text: `Delete Receivable Voucher #${row.voucherNo}?`,

            icon: 'warning',

            showCancelButton: true,

            confirmButtonColor: '#d33',

            cancelButtonColor: '#3085d6',

            confirmButtonText:
                t('common.actions.delete') ||
                'Delete',

            cancelButtonText:
                t('common.actions.cancel') ||
                'Cancel',
        })

        if (!result.isConfirmed) return

        try {
            setLoading(true)

            await axiosInstance.get(
                `delete-receivable-voucher/${row.receivableMasterId}`
            )

            showToast.success(
                'Receivable Voucher deleted successfully'
            )

            const newTotal = totalItems - 1

            const maxPage = Math.max(
                1,
                Math.ceil(newTotal / limit)
            )

            const targetPage =
                page > maxPage ? maxPage : page

            if (targetPage !== page) {
                setPage(targetPage)
            } else {
                fetchVouchers(
                    targetPage,
                    limit,
                    search,
                    fromDate,
                    toDate
                )
            }

        } catch (err) {
            console.error('Delete failed:', err)

            showToast.error(
                err?.response?.data?.message ||
                'Delete failed'
            )

        } finally {
            setLoading(false)
        }
    }

    /* ================= TABLE COLUMNS ================= */

    const columns = [
        {
            key: 'SNo',
            label:
                t('common.table.slNo') ||
                'Sl.No',

            align: 'center',

            width: '60px',
        },

        {
            key: 'receivableNo',

            label:
                t('receivable.table.voucherNo') ||
                'Voucher No',

            align: 'left',

            width: '120px',
        },

        {
            key: 'voucherNo',

            label:
                t('receivable.table.voucherCode') ||
                'Voucher Code',

            align: 'left',

            width: '130px',
        },

        {
            key: 'date',

            label:
                t('receivable.table.date') ||
                'Date',

            align: 'center',

            width: '120px',

            render: (value) =>
                value
                    ? new Date(value)
                          .toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                          })
                    : '-',
        },

        {
            key: 'partyName',

            label:
                t('receivable.table.partyName') ||
                'Party Name',

            align: 'left',

            width: '180px',
        },

        {
            key: 'paymentMode',

            label:
                t('receivable.table.paymentMode') ||
                'Payment Mode',

            align: 'center',

            width: '120px',

            render: (value) => (
                <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                        value === 'Cash'
                            ? 'bg-green-100 text-green-800'
                            : value === 'Bank'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-purple-100 text-purple-800'
                    }`}
                >
                    {value}
                </span>
            ),
        },

        {
            key: 'totalTax',

            label:
                t('receivable.table.totalTax') ||
                'Total Tax',

            align: 'right',

            width: '110px',

            render: (value) =>
                parseFloat(value || 0)
                    .toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    }),
        },

        {
            key: 'totalAmount',

            label:
                t('receivable.table.totalAmount') ||
                'Total Amount',

            align: 'right',

            width: '130px',

            render: (value) =>
                parseFloat(value || 0)
                    .toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    }),
        },

        {
            key: 'BillBalanceAmount',

            label:
                t('receivable.table.billBalance') ||
                'Bill Balance',

            align: 'right',

            width: '130px',

            render: (value) => (
                <span
                    className={`font-medium ${
                        parseFloat(value) > 0
                            ? 'text-red-600'
                            : 'text-green-600'
                    }`}
                >
                    {parseFloat(value || 0)
                        .toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                        })}
                </span>
            ),
        },
    ]

    /* ================= EXPORT ================= */

    const exportColumns = columns
        .filter((col) =>
            visibleColumnKeys.includes(col.key)
        )
        .map((col) => ({
            key: col.key,
            label: col.label,
            align: col.align || 'left',
            width:
                Math.round(
                    parseInt(col.width || 140) / 7
                ) || 14,
        }))

    const getExportOptions = () => ({
        fileName: 'Receivable_Voucher_List',
        title: 'Receivable Voucher List',
        subtitle: `From ${fromDate} To ${toDate}`,
        columns: exportColumns,
        data: vouchers,
        theme: 'professional',
    })

    const handleExportExcel = () => {
        if (!vouchers.length)
            return showToast.error(
                'No data to export'
            )

        exportGenericToExcel(
            getExportOptions()
        )
    }

    const handleExportPdf = () => {
        if (!vouchers.length)
            return showToast.error(
                'No data to export'
            )

        exportGenericToPdf({
            ...getExportOptions(),
            orientation: 'landscape',
        })
    }

    const handleExportCsv = () => {
        if (!vouchers.length)
            return showToast.error(
                'No data to export'
            )

        exportGenericToCsv(
            getExportOptions()
        )
    }

    /* ================= TABLE ACTIONS ================= */

    const actions = [
        ...(canEdit
            ? [{
                label: <FaEdit size={16} />,
                className:
                    'text-yellow-600 hover:text-yellow-800',
                title: 'Edit',
                onClick: handleEdit,
            }]
            : []),

        ...(canDelete
            ? [{
                label: <FaTrash size={16} />,
                className:
                    'text-red-600 hover:text-red-800',
                title: 'Delete',
                onClick: handleDelete,
            }]
            : []),
    ]

    /* ================= PERMISSION GATES ================= */

    if (!permFetched || permLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    if (!canView) {
        return <NoAccess message={message.view} />
    }

    /* ================= RENDER ================= */

    return (
        <div className="min-h-screen overflow-auto">

            <Navbar
                menus={menus}
                pageTitle={t('apps.accounts')}
                appIcon={appData?.icon}

                subTitle={`${t('menus.accounts.receivable') || 'Receivable Voucher'} - ${t('common.actions.list') || 'List'}`}

                actionButtons={[
                    ...(canAdd
                        ? [{
                            label:
                                t('common.actions.new') ||
                                'New',

                            onClick: handleNew,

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
                                        d="M12 4v16m8-8H4"
                                    />
                                </svg>
                            ),
                        }]
                        : []),

                    {
                        label:
                            t('common.actions.refresh') ||
                            'Refresh',

                        onClick: () =>
                            fetchVouchers(
                                page,
                                limit,
                                search,
                                fromDate,
                                toDate
                            ),

                        disabled: loading,

                        variant: 'outline',

                        icon: (
                            <svg
                                className={`w-4 h-4 ${
                                    loading
                                        ? 'animate-spin'
                                        : ''
                                }`}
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
                    ...(vouchers.length > 0
                        ? [{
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
                                          label:
                                              'Excel (.xlsx)',

                                          icon: (
                                              <svg
                                                  className="w-4 h-4 text-emerald-600"
                                                  fill="none"
                                                  stroke="currentColor"
                                                  viewBox="0 0 24 24"
                                              >
                                                  <rect
                                                      x="3"
                                                      y="3"
                                                      width="18"
                                                      height="18"
                                                      rx="2"
                                                      strokeWidth={2}
                                                  />

                                                  <path
                                                      d="M3 9h18M3 15h18M9 3v18"
                                                      strokeWidth={2}
                                                  />
                                              </svg>
                                          ),

                                          onClick:
                                              handleExportExcel,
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

                                                  <polyline
                                                      points="14 2 14 8 20 8"
                                                      strokeWidth={2}
                                                  />
                                              </svg>
                                          ),

                                          onClick:
                                              handleExportPdf,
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

                                                  <polyline
                                                      points="7 10 12 15 17 10"
                                                      strokeWidth={2}
                                                  />

                                                  <line
                                                      x1="12"
                                                      y1="15"
                                                      x2="12"
                                                      y2="3"
                                                      strokeWidth={2}
                                                  />
                                              </svg>
                                          ),

                                          onClick:
                                              handleExportCsv,
                                      },
                                  ],
                              },
                          ]
                        : []),
                ]}

                search={{
                    placeholder:
                        t('common.search') ||
                        'Search receivable vouchers...',

                    value: search,

                    onChange: handleSearchChange,
                }}

                filter={{
                    fromDate,
                    toDate,

                    onFromDateChange:
                        handleFromDateChange,

                    onToDateChange:
                        handleToDateChange,
                }}
            />

            <div className="">
                <ContentTable
                    columns={columns}
                    data={vouchers}
                    actions={actions}
                    loading={loading}
                    serverPagination={true}
                    currentPage={page}
                    totalPages={totalPages}
                    totalItems={totalItems}
                    itemsPerPage={limit}
                    onPageChange={handlePageChange}
                    onItemsPerPageChange={
                        handleItemsPerPageChange
                    }
                    emptyMessage={
                        t('receivable.empty') ||
                        'No receivable vouchers found'
                    }

                    onVisibleColumnsChange={
                        setVisibleColumnKeys
                    }

                    defaultVisibleColumns={
                        defaultVisibleColumns
                    }
                />
            </div>
        </div>
    )
}

export default ReceivableVoucherList