import React, { useEffect, useState, useMemo } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaPlus, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'

const BRANCH_ID = 1

const FeedMaster = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()

  // Data State
  const [feeds, setFeeds] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Redux State
  const selectedBranchId = useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID
  const userId = useSelector((state) => state.auth?.userData?.id)

  // Menu Configuration
  const feedApp = apps.find((app) => app.url === '/noticeboard')
  const menus = feedApp?.menus || []

  // Permission flags
  const { canAdd, canEdit, canDelete, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('feedMaster')

  /* ================= FETCH FEEDS ================= */
  const fetchFeeds = async () => {
    if (!selectedBranchId) return
    try {
      setLoading(true)
      const res = await axiosInstance.post(`/feedmaster`, { 
  branchId: selectedBranchId, 
  userId 
})
      let list = []
      if (Array.isArray(res?.data?.data)) {
        list = res.data.data
      } else if (Array.isArray(res?.data)) {
        list = res.data
      } else if (res?.data?.data && typeof res.data.data === 'object') {
        list = Object.values(res.data.data)
      }

      setFeeds(list)
    } catch (err) {
      console.error('❌ Fetch Feed Master ERROR:', err?.response?.data || err)
      setFeeds([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selectedBranchId) {
      fetchFeeds()
    }
  }, [selectedBranchId])

  /* ================= DELETE ================= */
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Do you want to delete this Feed?',
      icon: 'warning',
      showCancelButton: true,
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-feedmaster/${row.feedId}`)
      showToast.success(t('menus.feedMaster.toast.deleted') || 'Feed deleted successfully')
      await fetchFeeds()
    } catch (err) {
      console.error('Delete Feed Master ERROR:', err?.response?.data || err)
      showToast.error(t('menus.feedMaster.toast.error') || 'Delete failed')
    } finally {
      setLoading(false)
    }
  }

  /* ================= TABLE ================= */
  const tableData = feeds.map((item, index) => ({
    ...item,
    SNo: index + 1,
  }))

  const columns = [
    { key: 'SNo', label: t('menus.feedMaster.table.slNo') || 'Sl No', width: '80px' },
     {
      key: 'feedText',
      label: 'Type',
      width: '100px',
      render: (value) => (
        <div
          className="line-clamp-1"
          dangerouslySetInnerHTML={{ __html: value || '-' }}
        />
      )
    },
    { key: 'feedTarget', label: t('menus.feedMaster.table.feedTarget') || 'Feed Target', width: '150px' },
  ]

  // Search filter
  const filteredData = useMemo(() => {
    if (!search) return tableData
    return tableData.filter(
      (row) =>
        row.feedText?.toLowerCase().includes(search.toLowerCase()) ||
        row.feedTarget?.toLowerCase().includes(search.toLowerCase())
    )
  }, [tableData, search])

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

  /* ================= UI ================= */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.noticeboard') || 'Notice Board'}
        subTitle={t('menus.feedMaster.title') || 'Feed Master'}
        actionButtons={canAdd
          ? [{
            label: `${t('common.actions.new') || 'New'} (Ctrl+N)`,
            onClick: () => {
              navigate('/noticeboard/feedmaster/add')
            },
          }]
          : []
        }
        search={{
          placeholder: t('common.search') || 'Search...',
          value: search,
          onChange: setSearch,
        }}
      />

      {/* Table */}
      <div className="space-y-0">
        <ContentTable
          columns={columns}
          data={filteredData}
          loading={loading}
          actions={[
            ...(canEdit
              ? [
                  {
                    label: <FaEdit size={16} />,
                    className: 'text-yellow-600 hover:text-yellow-800',
                    onClick: (row) => {
                      navigate(`/noticeboard/feedmaster/edit/${row.feedId}`)
                    },
                    title: 'Edit',
                  },
                ]
              : []),
            ...(canDelete
              ? [
                  {
                    label: <FaTrash size={16} />,
                    className: 'text-red-600 hover:text-red-800',
                    onClick: handleDelete,
                    title: 'Delete',
                  },
                ]
              : []),
          ]}
          emptyMessage={t('menus.feedMaster.empty') || 'No feed entries found'}
        />
      </div>
    </>
  )
}

export default FeedMaster
