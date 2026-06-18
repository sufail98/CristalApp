import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import ContentTable from '../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import FeeSettingsFilter from './FeeSettingsFilter'

const BRANCH_ID = 1

const FeeSettings = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const userId = useSelector((state) => state.auth.userData?.id)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('feesettings')

  const feesApp = apps.find((app) => app.url === '/fees')
  const menus = feesApp?.menus || []

  const [feeSettings, setFeeSettings] = useState([])
  const [loading, setLoading] = useState(false)

  if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) return <NoAccess message={message.view} />
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
  accyear: '',
  standardId: '',
  feeMonthId: '',
})

  /* ================= API ================= */

  const fetchFeeSettings = async () => {
    try {
      setLoading(true)
     const res = await axiosInstance.post(`/feesettings`, {
      branchId: BRANCH_ID,
      userId: null,
      accyear: filters.accyear || null,
      class: filters.standardId || null,
      feemonth: filters.feeMonthId || null,
    })
      setFeeSettings(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch fee settings failed:', err)
      showToast.error(t('feeSettingsPage.toast.fetchError'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFeeSettings()
  }, [filters])

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('feeSettingsPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/feesetting-delete/${row.id || row.FeeSettingId}`)
      showToast.success(t('feeSettingsPage.toast.deleted'))
      await fetchFeeSettings()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('feeSettingsPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredFeeSettings = feeSettings.filter((item) => {
  const matchesSearch =
    item.AccYear?.toLowerCase().includes(search.toLowerCase()) ||
    item.Amount?.toString().includes(search) ||
    item.taxType?.toLowerCase().includes(search.toLowerCase()) ||
    item.ledgerName?.toLowerCase().includes(search.toLowerCase()) ||
    item.taxName?.toLowerCase().includes(search.toLowerCase()) ||
    item.FeeMonth?.toLowerCase().includes(search.toLowerCase()) ||
    item.Standard?.toString().includes(search)

  const matchesStandard = filters.standardId
  ? String(item.StandardId ?? item.Standard) === String(filters.standardId)
  : true

  const matchesFeeMonth = filters.feeMonthId
  ? String(item.FeeMonthId ?? item.FeeMonth) === String(filters.feeMonthId)
  : true

  return matchesSearch && matchesStandard && matchesFeeMonth
})

const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const handleClearFilters = () => {
    setFilters({ accyear: '', standardId: '', feeMonthId: '' })
  }

  /* ================= ALL COLUMNS (including hidden) ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'left',
      width: '80px',
    },
    // ── Default visible columns ──
    {
      key: 'AccYear',
      label: t('feeSettingsPage.table.accYear'),
    },
     {
      key: 'Standard',
      label: t('feeSettingsPage.table.standard'),
      align: 'center',
      width: '100px',
    },
    
   
    {
      key: 'FeeMonth',
      label: t('feeSettingsPage.table.feeMonth'),
      align: 'center',
      width: '120px',
    },
    {
      key: 'ledgerName',
      label: t('feeSettingsPage.table.ledgerName') || 'Ledger Name',
    },
    {
      key: 'taxName',
      label: t('feeSettingsPage.table.taxName') || 'Tax',
    },
    {
      key: 'Amount',
      label: t('feeSettingsPage.table.amount'),
      align: 'right',
      width: '100px',
      render: (value) => `${Number(value)?.toFixed(2) || '0.00'}`,
    },
    {
      key: 'DueDate',
      label: t('feeSettingsPage.table.dueDate'),
      align: 'center',
      width: '120px',
    },
    {
      key: 'Status',
      label: t('common.table.status'),
      align: 'center',
      width: '80px',
      render: (value) =>
        value ? (
          <span className="px-2 py-1 text-xs font-semibold text-green-800 bg-green-200 rounded">
            {t('common.status.active')}
          </span>
        ) : (
          <span className="px-2 py-1 text-xs font-semibold text-red-800 bg-red-200 rounded">
            {t('common.status.inactive')}
          </span>
        ),
    },
    // ── Hidden by default columns (toggle via gear icon) ──
  
   
   
    {
      key: 'StartingDate',
      label: t('feeSettingsPage.table.startingDate') || 'Starting Date',
      align: 'center',
      width: '120px',
    },
    {
      key: 'Refundable',
      label: t('feeSettingsPage.table.refundable') || 'Refundable',
      align: 'center',
      width: '100px',
      render: (value) =>
        value ? (
          <span className="px-2 py-1 text-xs font-semibold text-blue-800 bg-blue-200 rounded">Yes</span>
        ) : (
          <span className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-200 rounded">No</span>
        ),
    },
    {
      key: 'NewAdmission',
      label: t('feeSettingsPage.table.newAdmission') || 'New Admission',
      align: 'center',
      width: '120px',
    },
    {
      key: 'Consession',
      label: t('feeSettingsPage.table.concession') || 'Concession',
      align: 'center',
      width: '100px',
      render: (value) =>
        value ? (
          <span className="px-2 py-1 text-xs font-semibold text-blue-800 bg-blue-200 rounded">Yes</span>
        ) : (
          <span className="px-2 py-1 text-xs font-semibold text-gray-800 bg-gray-200 rounded">No</span>
        ),
    },
    {
      key: 'taxType',
      label: t('feeSettingsPage.table.taxType') || 'Tax Type',
      align: 'center',
      width: '100px',
    },
    
  ]

  /* ── Only these column keys are visible on first load ── */
  const defaultVisibleColumns = [
    'SNo',
    'AccYear',
    'Standard',
    'FeeMonth',
    'ledgerName',
    'taxName',
    'Amount',
    'DueDate',
    'Status',
  ]

  /* ================= ACTIONS ================= */

  const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: (row) =>
      navigate(`/fees/master/fee-settings/edit/${row.id || row.FeeSettingId}`),
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
  }] : []),
]
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.fees')}
        subTitle={t('feeSettingsPage.title')}
        actionButtons={canAdd ? [{
  label: t('common.actions.new'),
  onClick: () => navigate('/fees/master/fee-settings/add'),
}] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <FeeSettingsFilter
      filters={filters}
      onFilterChange={handleFilterChange}
      onClearFilters={handleClearFilters}
    />

      <div>
        <ContentTable
          columns={columns}
          data={filteredFeeSettings}
          actions={actions}
          loading={loading}
          maxHeight="70vh"
          defaultVisibleColumns={defaultVisibleColumns}
          emptyMessage={t('feeSettingsPage.empty')}
        />
      </div>
    </>
  )
}

export default FeeSettings