import React, { useEffect, useState, useCallback } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import DailyLogsFormModal from './Dailylogsformmodal'

const BRANCH_ID = 1

const DailyLogs = () => {
  const [dailyLogs, setDailyLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const { canAdd, canEdit, canDelete, canView, message,
          loading: permLoading, fetched: permFetched } = usePermission('dailylog')

  /* modal state */
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  /* ================= FETCH ================= */

  const fetchDailyLogs = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get(`/get-all-dailylogs/${BRANCH_ID}`)
      setDailyLogs(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch daily logs failed:', err)
      showToast.error(t('dailyLogsPage.toast.fetchError'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    fetchDailyLogs()
  }, [fetchDailyLogs])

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

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    console.log('DELETE ROW:', row)
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('dailyLogsPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-dailylogs/${row.DailyLogsId}`)
      showToast.success(t('dailyLogsPage.toast.deleted'))
      await fetchDailyLogs()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('dailyLogsPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredDailyLogs = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return dailyLogs
    return dailyLogs.filter(
      (item) =>
        item.log_date?.toLowerCase().includes(q) ||
        item.notes?.toLowerCase().includes(q) ||
        item.created_by?.toLowerCase().includes(q)
    )
  }, [search, dailyLogs])

  const formatDate = (value) => {
  if (!value) return '-'
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [d, m, y] = value.split('-')
    return `${d}-${new Date(`${y}-${m}-${d}`).toLocaleString('en-GB', { month: 'short' })}-${y}`
  }
  const d = new Date(value)
  if (isNaN(d)) return value
  return d
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    .replace(/ /g, '-')
}

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    { key: 'log_date', label: "Log Date", render: (value) => formatDate(value) },
    { key: 'notes', label: "Notes" },
    // { key: 'created_by', label: t('dailyLogsPage.table.createdBy') },
  ]

 const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: openEditModal,
    variant: 'outline',
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
    variant: 'outline',
    danger: true,
  }] : []),
]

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
    <>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle="dailyLogs"
        actionButtons={
  canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredDailyLogs}
          actions={actions}
          loading={loading}
          emptyMessage={t('dailyLogsPage.empty')}
        />
      </div>

      {/* ---- Self-contained modal ---- */}
      <DailyLogsFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        onClose={closeModal}
        onSuccess={fetchDailyLogs}
      />
    </>
  )
}

export default DailyLogs