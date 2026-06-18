import React, { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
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
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const LibraryPublisher = () => {
  const [publishers, setPublishers] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)
  const navigate = useNavigate()

  const settingsApp = apps.find((app) => app.url === '/settings')
  const menus = settingsApp?.menus || []

  const {
    canAdd,
    canEdit,
    canDelete,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('libraryPublisher')

  /* ================= FETCH ================= */

  const fetchPublishers = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(`/librarypublishers`, {
        branchId: String(BRANCH_ID),
        userId: String(userId),
      })
      setPublishers(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch library publishers failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchPublishers()
  }, [fetchPublishers])

  /* ================= NAVIGATION ================= */

  const goToAdd = () => navigate('/library/master/library-publisher/add')

  const goToEdit = (row) =>
  navigate(
    `/library/master/library-publisher/edit/${row.PublisherId}`,
    { state: { editData: row } }
  )

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('libraryPublisherPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-librarypublisher/${row.PublisherId}`)
      showToast.success(t('libraryPublisherPage.toast.deleted'))
      await fetchPublishers()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('libraryPublisherPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredPublishers = publishers.filter(
    (item) =>
      item.PublisherName?.toLowerCase().includes(search.toLowerCase()) ||
      item.Address?.toLowerCase().includes(search.toLowerCase()) ||
      item.Phone?.includes(search) ||
      item.email?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo'), width: '80px' },
    { key: 'PublisherName', label: t('libraryPublisherPage.table.publisherName') },
    { key: 'Address', label: t('libraryPublisherPage.table.address') },
    { key: 'Phone', label: t('libraryPublisherPage.table.phone') },
    { key: 'email', label: t('libraryPublisherPage.table.email') },
    { key: 'Narration', label: t('libraryPublisherPage.table.narration') },
  ]

  const actions = [
    ...(canEdit
      ? [
          {
            label: <FaEdit size={16} />,
            className: 'text-yellow-600 hover:text-yellow-800',
            onClick: goToEdit,
          },
        ]
      : []),
    ...(canDelete
      ? [
          {
            label: <FaTrash size={16} />,
            className: 'text-red-600 hover:text-red-800',
            onClick: handleDelete,
          },
        ]
      : []),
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
        pageTitle={t('apps.library') || 'Library'}
        subTitle={t('libraryPublisherPage.title')}
        actionButtons={
          canAdd
            ? [{ label: t('common.actions.new'), onClick: goToAdd }]
            : []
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
          data={filteredPublishers}
          actions={actions}
          loading={loading}
          emptyMessage={t('libraryPublisherPage.empty')}
        />
      </div>
    </>
  )
}

export default LibraryPublisher