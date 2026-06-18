import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash, FaToggleOn, FaToggleOff } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import FinancialYearFormModal from './FinancialYearFormModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const toInputDate = (val) => {
  if (!val) return ''
  const s = val.toString().split('T')[0].split(' ')[0]
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
    const [d, m, y] = s.split('-')
    return `${y}-${m}-${d}`
  }
  return s
}

const getRowId = (row) => row.yearId

const BRANCH_ID = 1

const FinancialYear = () => {
  const [financialYears, setFinancialYears] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const settingsApp = apps.find((app) => app.url === '/settings')
  const menus = settingsApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('financialYear')

  /* ================= FETCH ================= */

  const fetchFinancialYears = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/financial-years', {
  params: {
    userId: userId,
  },
})
      const data = res.data?.data || res.data || []
      console.log('API row sample:', data[0]) 
      setFinancialYears(data)
    } catch (err) {
      console.error('Fetch financial years failed:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFinancialYears()
  }, [fetchFinancialYears])

  /* ================= MODAL OPEN / CLOSE ================= */

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setIsModalOpen(true)
  }

  const closeModal = () => setIsModalOpen(false)

  /* ================= TOGGLE STATUS ================= */

  const handleToggleStatus = async (row) => {
    const id = getRowId(row)
    const newStatus = !row.closed
    const statusLabel = newStatus
      ? t('financialYearPage.status.closed')
      : t('financialYearPage.status.open')

    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('financialYearPage.confirm.toggle', { status: statusLabel }),
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: t('common.actions.confirm'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/toggle-financial-year-status/${id}`)
      showToast.success(
        t('financialYearPage.toast.toggled', { status: statusLabel })
      )
      await fetchFinancialYears()
    } catch (err) {
      console.error('Toggle status failed:', err)
      showToast.error(t('financialYearPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('financialYearPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-financial-year/${getRowId(row)}`)
      showToast.success(t('financialYearPage.toast.deleted'))
      await fetchFinancialYears()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('financialYearPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredFinancialYears = financialYears
    .map((item) => ({
  ...item,
  fromDate: toInputDate(item.fromDate),
  toDate: toInputDate(item.toDate),
  closed: item.closed === true || item.closed === 1 || item.closed === 'true',
  statusLabel: item.closed === true || item.closed === 1 || item.closed === 'true'
    ? t('financialYearPage.status.closed')
    : t('financialYearPage.status.open'),
}))
    .filter(
      (item) =>
        item.fromDate?.toLowerCase().includes(search.toLowerCase()) ||
        item.toDate?.toLowerCase().includes(search.toLowerCase()) ||
        item.statusLabel?.toLowerCase().includes(search.toLowerCase())
    )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    {
      key: 'fromDate',
      label: t('financialYearPage.table.fromDate'),
    },
    {
      key: 'toDate',
      label: t('financialYearPage.table.toDate'),
    },
    {
  key: 'statusLabel',
  label: t('financialYearPage.table.status'),
  render: (value) => (
    <span
      className={`px-2 py-1 rounded-full text-xs font-semibold ${
        value === t('financialYearPage.status.closed')
          ? 'bg-red-100 text-red-700'
          : 'bg-green-100 text-green-700'
      }`}
    >
      {value}
    </span>
  ),
},
  ]

  const actions = [
  ...(canEdit ? [{
    render: (row) =>
      row.closed ? (
        <FaToggleOff size={18} />
      ) : (
        <FaToggleOn size={18} />
      ),
    label: null,
    className: (row) =>
      row.closed
        ? 'text-gray-400 hover:text-green-600'
        : 'text-green-600 hover:text-green-800',
    onClick: handleToggleStatus,
  }] : []),
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: openEditModal,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
  }] : []),
]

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
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.settings')}
        subTitle={t('financialYearPage.title')}
        actionButtons={canAdd ? [
  { label: t('common.actions.new'), onClick: openAddModal },
] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredFinancialYears}
          actions={actions}
          loading={loading}
          emptyMessage={t('financialYearPage.empty')}
        />
      </div>

      <FinancialYearFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        onClose={closeModal}
        onSuccess={fetchFinancialYears}
      />
    </>
  )
}

export default FinancialYear