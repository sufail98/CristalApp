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
import CallLogsFormModal from './Calllogsformmodal'
import { useSelector } from 'react-redux'

const CallLogs = () => {
  const [callLogs, setCallLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  /* modal state */
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  const selectedBranchId =
  useSelector((state) => state.auth?.userData?.branchId) || 1

  const { canAdd, canEdit, canDelete, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('calls')

  /* ================= FETCH ================= */

  const fetchCallLogs = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get(
  `/get-all-calllogs/${selectedBranchId}`
)
      const data = res.data?.data || res.data || []
      setCallLogs(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch call logs failed:', err)
      showToast.error('Failed to fetch call logs')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCallLogs()
  }, [fetchCallLogs])

  /* ================= MODAL ================= */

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
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this call log?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-calllogs/${row.CallLogId}`)
      showToast.success('Call log deleted successfully')
      await fetchCallLogs()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete call log')
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredLogs = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return callLogs
    return callLogs.filter(
      (item) =>
        item.caller_name?.toLowerCase().includes(q) ||
        item.phone?.trim().includes(q) ||
        item.call_type?.toLowerCase().includes(q) ||
        item.purpose?.toLowerCase().includes(q) ||
        item.forwarded_to?.toLowerCase().includes(q) ||
        item.message?.toLowerCase().includes(q)
    )
  }, [search, callLogs])

  /* ================= COLUMNS ================= */

  const columns = [
    { key: 'SNo',          label: t('common.table.slNo') || 'Sl No', width: '70px' },
    { key: 'caller_name',  label: 'Caller Name',    align: 'left', width: '160px' },
    { key: 'phone',        label: 'Phone',          align: 'left', width: '130px' },
    { key: 'call_type',    label: 'Call Type',      align: 'left', width: '120px' },
    { key: 'purpose',      label: 'Purpose',        align: 'left', width: '150px' },
    { key: 'message',      label: 'Message',        align: 'left', width: '200px' },
    { key: 'forwarded_to', label: 'Forwarded To',   align: 'left', width: '140px' },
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
        subTitle="Call Logs"
        actionButtons={[
  ...(canAdd ? [{
    label: 'New Call Log',
    onClick: openAddModal,
    variant: 'primary',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
      </svg>
    ),
  }] : []),
  {
    label: 'Refresh',
    onClick: fetchCallLogs,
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
        search={{
          placeholder: 'Search by name, phone, type, purpose...',
          value: search,
          onChange: setSearch,
        }}
      />

      <ContentTable
        columns={columns}
        data={filteredLogs}
        actions={actions}
        loading={loading}
        emptyMessage="No call logs found"
      />

      <CallLogsFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        onClose={closeModal}
        onSuccess={fetchCallLogs}
      />
    </>
  )
}

export default CallLogs