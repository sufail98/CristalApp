import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import PostFormModal from './PostFormModal'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const Post = () => {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  /* modal state — only open/close + which row */
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('post')
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const userId = useSelector(
  (state) => state.auth?.userData?.id 
)
  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  /* ================= FETCH ================= */

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/posts', {
  branchId: Number(BRANCH_ID),
  userId: null,
})
      setPosts(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch posts failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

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
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('postPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-post/${row.PostId || row.id}`)
      showToast.success(t('postPage.toast.deleted'))
      await fetchPosts()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('postPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredPosts = posts.filter(
    (item) =>
      item.Post?.toLowerCase().includes(search.toLowerCase()) ||
      item.PinCode?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'center',
      width: '60px',
    },
    { key: 'Post', label: t('postPage.table.post') },
    { key: 'PinCode', label: t('postPage.table.pinCode') },
  ]

  const actions = [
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

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.admission')}
        subTitle={t('postPage.title')}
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
          data={filteredPosts}
          actions={actions}
          loading={loading}
          emptyMessage={t('postPage.empty')}
        />
      </div>

      {/* ---- Self-contained modal ---- */}
      <PostFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        userId={null}
        onClose={closeModal}
        onSuccess={fetchPosts}
      />
    </>
  )
}

export default Post