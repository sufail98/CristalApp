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
import LibraryAuthorModal from './LibraryAuthorModal'
import { useSelector } from 'react-redux'

const LibraryAuthor = () => {
  const [authors, setAuthors] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()

  const userId = useSelector((state) => state.auth?.userData?.id)
  const branchId = useSelector(
    (state) => state.auth?.userData?.branchId || 1
  )

  const {
    canAdd,
    canEdit,
    canDelete,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('library-author')

  const studentsApp = apps.find((app) => app.url === '/students/dashboard')
  const menus = studentsApp?.menus || []

  /* ── Fetch ── */
  const fetchAuthors = useCallback(async () => {
    try {
      setLoading(true)

      const res = await axiosInstance.post('/libraryauthors', {
        branchId: String(branchId),
        userId: String(userId),
      })

      setAuthors(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch library authors failed:', err)
      showToast.error('Failed to load library authors')
    } finally {
      setLoading(false)
    }
  }, [branchId, userId])

  useEffect(() => {
    fetchAuthors()
  }, [fetchAuthors])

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
      text: 'This library author will be permanently deleted.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)

      await axiosInstance.get(
        `/delete-libraryauthor/${row.AuthorId || row.id}`
      )

      showToast.success('Library author deleted successfully')

      await fetchAuthors()
    } catch (err) {
      console.error('Delete failed:', err)

      showToast.error(
        err?.response?.data?.message ||
          'Failed to delete library author'
      )
    } finally {
      setLoading(false)
    }
  }

  /* ── Search filter ── */
  const filteredAuthors = authors.filter(
    (item) =>
      item.AuthorName
        ?.toLowerCase()
        .includes(search.toLowerCase()) ||
      item.Narration
        ?.toLowerCase()
        .includes(search.toLowerCase())
  )

  /* ── Table config ── */
  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo') || 'Sl No',
      width: '80px',
      align: 'center',
    },
    {
      key: 'AuthorName',
      label: 'Author Name',
    },
    {
      key: 'Narration',
      label: 'Narration',
      render: (value) =>
        value || (
          <span className="text-gray-400 text-xs">—</span>
        ),
    },
  ]

  const actions = [
    ...(canEdit
      ? [
          {
            label: <FaEdit size={16} />,
            className:
              'text-yellow-600 hover:text-yellow-800',
            onClick: openEditModal,
          },
        ]
      : []),

    ...(canDelete
      ? [
          {
            label: <FaTrash size={16} />,
            className:
              'text-red-600 hover:text-red-800',
            onClick: handleDelete,
          },
        ]
      : []),
  ]

  /* ── Render ── */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.library') || 'Library'}
        subTitle="Library Author"
        actionButtons={
          canAdd
            ? [
                {
                  label:
                    t('common.actions.new') || 'New',
                  onClick: openAddModal,
                },
              ]
            : []
        }
        search={{
          placeholder:
            t('common.search') || 'Search...',
          value: search,
          onChange: setSearch,
        }}
      />

      <div>
        <ContentTable
          columns={columns}
          data={filteredAuthors}
          actions={actions}
          loading={loading}
          emptyMessage="No library authors found"
        />
      </div>

      <LibraryAuthorModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={branchId}
        onClose={closeModal}
        onSuccess={fetchAuthors}
      />
    </>
  )
}

export default LibraryAuthor