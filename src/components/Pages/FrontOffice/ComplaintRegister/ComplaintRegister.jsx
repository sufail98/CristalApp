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
import ComplaintRegisterFormModal from './ComplaintRegisterFormModal'
import { useSelector } from 'react-redux'



const ComplaintRegister = () => {
  
const selectedBranchId =
  useSelector((state) => state.auth?.userData?.branchId) || 1

  const { canAdd, canEdit, canDelete, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('complaints')

  const [complaints, setComplaints] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  /* modal state */
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  /* ================= FETCH ================= */

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get(
  `/get-all-complaintregister/${selectedBranchId}`
)
      setComplaints(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch complaints failed:', err)
      showToast.error(t('complaintRegisterPage.toast.fetchError'))
    } finally {
      setLoading(false)
    }
  }, [t, selectedBranchId])

  useEffect(() => {
    fetchComplaints()
  }, [fetchComplaints])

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
      text: t('complaintRegisterPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
    await axiosInstance.get(
  `/delete-complaintregister/${row.ComplaintRegisterId}`
)
      showToast.success(t('complaintRegisterPage.toast.deleted'))
      await fetchComplaints()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('complaintRegisterPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredComplaints = React.useMemo(() => {
  const q = search.trim().toLowerCase()
  if (!q) return complaints
  return complaints.filter((item) =>
    item.name?.toLowerCase().includes(q) ||
    item.phone?.trim().includes(q) ||
    item.category?.toLowerCase().includes(q) ||
    item.complaint?.toLowerCase().includes(q) ||
    item.assigned_to?.toLowerCase().includes(q) ||
    item.status?.toLowerCase().includes(q)
  )
}, [search, complaints])

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    { key: 'name', label: t('complaintRegisterPage.table.name') },
    { key: 'phone', label: t('complaintRegisterPage.table.phone') },
    { key: 'category', label: t('complaintRegisterPage.table.category') },
    { key: 'complaint', label: t('complaintRegisterPage.table.complaint') },
    { key: 'priority', label: t('complaintRegisterPage.table.priority') },
    { key: 'assigned_to', label: t('complaintRegisterPage.table.assignedTo') },
    { key: 'status', label: t('complaintRegisterPage.table.status') },
    { key: 'remarks', label: t('complaintRegisterPage.table.remarks') },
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
        subTitle="Complaint Register"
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
          data={filteredComplaints}
          actions={actions}
          loading={loading}
          emptyMessage={t('complaintRegisterPage.empty')}
        />
      </div>

      {/* ---- Self-contained modal ---- */}
      <ComplaintRegisterFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={selectedBranchId}
        onClose={closeModal}
        onSuccess={fetchComplaints}
      />
    </>
  )
}

export default ComplaintRegister