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

const GeneralReminder = () => {
  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)
  const navigate = useNavigate()

  const settingsApp = apps.find((app) => app.url === '/settings')
  const menus = settingsApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('generalReminder')

  /* ================= FETCH ================= */

  const fetchReminders = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(`/general-reminder/all`, {
  branchId: BRANCH_ID,
  userId: String(userId),
})
      setReminders(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch general reminders failed:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchReminders()
  }, [fetchReminders])

  /* ================= NAVIGATION ================= */

  const goToAdd = () => {
    navigate('/settings/general-reminder/add')
  }

  const goToEdit = (row) => {
    navigate(`/settings/general-reminder/edit/${row.id || row.reminderId}`, {
      state: { editData: row },
    })
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('generalReminderPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.delete(`/general-reminder/delete/${row.id || row.reminderId}`)
      showToast.success(t('generalReminderPage.toast.deleted'))
      await fetchReminders()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('generalReminderPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredReminders = reminders
    .map((item) => ({
      ...item,
      start_date: item.start_date
        ? item.start_date.toString().split(' ')[0].split('T')[0]
        : '',
      end_date: item.end_date
        ? item.end_date.toString().split(' ')[0].split('T')[0]
        : '',
    }))
    .filter(
      (item) =>
        item.title?.toLowerCase().includes(search.toLowerCase()) ||
        item.priority?.toLowerCase().includes(search.toLowerCase()) ||
        item.status?.toLowerCase().includes(search.toLowerCase()) ||
        item.start_date?.includes(search)
    )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    { key: 'title', label: t('generalReminderPage.table.title') },
    { key: 'start_date', label: t('generalReminderPage.table.startDate') },
    { key: 'start_time', label: t('generalReminderPage.table.startTime') },
    { key: 'end_date', label: t('generalReminderPage.table.endDate') },
    { key: 'end_time', label: t('generalReminderPage.table.endTime') },
    { key: 'priority', label: t('generalReminderPage.table.priority') },
    { key: 'status', label: t('generalReminderPage.table.status') },
  ]

  const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: goToEdit,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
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
        subTitle={t('generalReminderPage.title')}
        actionButtons={canAdd ? [
  { label: t('common.actions.new'), onClick: goToAdd },
] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredReminders}
          actions={actions}
          loading={loading}
          emptyMessage={t('generalReminderPage.empty')}
        />
      </div>
    </>
  )
}

export default GeneralReminder