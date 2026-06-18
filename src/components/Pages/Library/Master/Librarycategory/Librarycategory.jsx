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
import LibraryCategoryModal from './LibraryCategoryModal'
import { useSelector } from 'react-redux'

const LibraryCategory = () => {
  const [categories, setCategories] = useState([])
  const [loading,    setLoading]    = useState(false)
  const [search,     setSearch]     = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode,        setMode]        = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const userId   = useSelector((state) => state.auth?.userData?.id   || 0)
  const branchId = useSelector((state) => state.auth?.userData?.branchId || 1)

  const {
    canAdd, canEdit, canDelete, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('library-category')

  const studentsApp = apps.find((app) => app.url === '/students/dashboard')
  const menus = studentsApp?.menus || []

  /* ── Fetch ── */
  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/librarycategories', {
        branchId: String(branchId),
        userId:   String(userId),
      })
      setCategories(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch library categories failed:', err)
      showToast.error('Failed to load library categories')
    } finally {
      setLoading(false)
    }
  }, [branchId, userId])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  /* ── Permission guards ── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  /* ── Modal open/close ── */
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

  /* ── Delete ── */
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text:  'This library category will be permanently deleted.',
      icon:  'warning',
      showCancelButton:  true,
      confirmButtonText: 'Delete',
      cancelButtonText:  'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-librarycategory/${row.CategoryId || row.id}`)
      showToast.success('Library category deleted successfully')
      await fetchCategories()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete library category')
    } finally {
      setLoading(false)
    }
  }

  /* ── Search filter ── */
  const filteredCategories = categories.filter((item) =>
    item.CategoryName?.toLowerCase().includes(search.toLowerCase()) ||
    item.Narration?.toLowerCase().includes(search.toLowerCase())
  )

  /* ── Table config ── */
  const columns = [
    {
      key:   'SNo',
      label: t('common.table.slNo') || 'Sl No',
      width: '80px',
      align: 'center',
    },
    {
      key:   'CategoryName',
      label: 'Category Name',
    },
    {
      key:   'Narration',
      label: 'Narration',
      render: (value) => value || <span className="text-gray-400 text-xs">—</span>,
    },
  ]

  const actions = [
    ...(canEdit ? [{
      label:     <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick:   openEditModal,
    }] : []),
    ...(canDelete ? [{
      label:     <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick:   handleDelete,
    }] : []),
  ]

  /* ── Render ── */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.library') || 'Library'}
        subTitle="Library Category"
        actionButtons={
          canAdd ? [{ label: t('common.actions.new') || 'New', onClick: openAddModal }] : []
        }
        search={{
          placeholder: t('common.search') || 'Search...',
          value:        search,
          onChange:     setSearch,
        }}
      />

      <div>
        <ContentTable
          columns={columns}
          data={filteredCategories}
          actions={actions}
          loading={loading}
          emptyMessage="No library categories found"
        />
      </div>

      <LibraryCategoryModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={branchId}
        onClose={closeModal}
        onSuccess={fetchCategories}
      />
    </>
  )
}

export default LibraryCategory