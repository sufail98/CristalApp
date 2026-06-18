import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import UserFormModal from './UserFormModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const User = () => {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()

  // ── Match your branchSlice shape ─────────────────────────────────────────
  const selectedBranchId = 1
  const userId = useSelector((state) => state.auth.userData.id);
  console.log(userId)

  const settingsApp = apps.find((app) => app.nameKey === 'apps.settings')
  const menus = settingsApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('user')

  /* ================= FETCH ================= */

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/users', {
        branchId: selectedBranchId || 1,
        userId: Number(userId),
      })
      setUsers(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch users failed:', err)
      showToast.error(t('common.toast.fetchError'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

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
      title: t('common.confirm.title'),
      text: t('userPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const userId = row.id || row.userId || row.UserId
      await axiosInstance.get(`/delete-user/${userId}`)
      showToast.success(t('userPage.toast.deleted'))
      await fetchUsers()
    } catch (err) {
      console.error('Delete user failed:', err)
      showToast.error(t('userPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredUsers = users.filter((item) =>
    item.username?.toLowerCase().includes(search.toLowerCase()) ||
    item.name?.toLowerCase().includes(search.toLowerCase()) ||
    item.usergroupName?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo'), width: '80px' },
    { key: 'username', label: t('userPage.table.username') },
    { key: 'name', label: t('userPage.table.name') },
    { key: 'employeeName', label: t('userPage.table.employee') },
    { key: 'usergroupName', label: t('userPage.table.userGroup') },
    {
      key: 'Status',
      label: t('userPage.table.status'),
      render: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${value ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
          {value ? t('common.status.active') : t('common.status.inactive')}
        </span>
      ),
    },
  ]

  const tableData = filteredUsers.map((item, index) => ({
    ...item,
    SNo: index + 1,
    usergroupName: item.usergroupName || item.usergroup?.usergroupName || '-',
  }))

  const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: openEditModal,
      title: 'Edit',
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
      title: 'Delete',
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
        subTitle={t('userPage.title')}
        actionButtons={canAdd ? [
          { label: t('common.actions.new'), onClick: openAddModal },
        ] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div>
        <ContentTable
          columns={columns}
          data={tableData}
          actions={actions}
          loading={loading}
          emptyMessage={t('userPage.empty')}
        />
      </div>

      <UserFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={selectedBranchId}
        onClose={closeModal}
        onSuccess={fetchUsers}
      />
    </>
  )
}

export default User