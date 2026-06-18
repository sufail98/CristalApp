import React, { useEffect, useState, useCallback } from 'react'
import { ShieldAlert } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash, FaToggleOn, FaToggleOff } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import UserGroupFormModal from './UserGroupFormModal'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const UserGroup = () => {
  const [userGroups, setUserGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const navigate = useNavigate()
const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('usergroup')
  const settingsApp = apps.find((app) => app.url === '/settings')
  const menus = settingsApp?.menus || []

  /* ================= FETCH ================= */

  const fetchUserGroups = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/user-groups', { userId }) 
      setUserGroups(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch user groups failed:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchUserGroups()
  }, [fetchUserGroups])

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
    const id = row.usergroupId || row.id
    try {
      setLoading(true)
      await axiosInstance.get(`/toggle-user-group-status/${id}`)
      showToast.success(t('userGroupPage.toast.statusToggled'))
      await fetchUserGroups()
    } catch (err) {
      console.error('Toggle status failed:', err)
      showToast.error(t('userGroupPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('userGroupPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-user-group/${row.usergroupId || row.id}`)
      showToast.success(t('userGroupPage.toast.deleted'))
      await fetchUserGroups()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('userGroupPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredUserGroups = userGroups.filter((item) =>
    item.usergroupName?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    { key: 'usergroupName', label: t('userGroupPage.table.name') },
    {
      key: 'activeStatus',
      label: t('userGroupPage.table.status'),
    render: (value, row) => (
  <span
    className={`px-2 py-1 rounded-full text-xs font-medium ${
      Number(value) === 1
        ? 'bg-green-100 text-green-700'
        : 'bg-red-100 text-red-700'
    }`}
  >
    {Number(value) === 1
      ? t('common.status.active')
      : t('common.status.inactive')}
  </span>
),
    },
  ]

 const actions = [
  {
    label: (row) =>
      Number(row.activeStatus) === 1 ? (
        <FaToggleOn size={18} className="text-green-600" />
      ) : (
        <FaToggleOff size={18} className="text-gray-400" />
      ),
    className: 'hover:opacity-75',
    onClick: handleToggleStatus,
    hidden: !canEdit,                         // ← ADD
  },
  {
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: openEditModal,
    hidden: !canEdit,                         // ← ADD
  },
  {
    label: <ShieldAlert size={16} />,         // ← ADD entire block
    className: 'text-green-600 hover:text-green-800',
    title: 'Privileges',
    onClick: (row) => navigate(`/settings/master/user-group/${row.usergroupId || row.id}/privileges`),
    hidden: !canEdit,
  },
  {
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
    hidden: !canDelete,                       // ← ADD
  },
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
        subTitle={t('userGroupPage.title')}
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
          data={filteredUserGroups}
          actions={actions}
          loading={loading}
          emptyMessage={t('userGroupPage.empty')}
        />
      </div>

      <UserGroupFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        onClose={closeModal}
        onSuccess={fetchUserGroups}
      />
    </>
  )
}

export default UserGroup