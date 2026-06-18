import React, { useEffect, useState } from 'react'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { useNavigate, useLocation } from 'react-router-dom'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash, FaEye } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import ContentTable from '../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

const BRANCH_ID = 1

const FeeReminder = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const userId = useSelector((state) => state.auth.userData?.id)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('feereminder')

  const feesApp = apps.find((app) => app.url === '/fees')
  const menus = feesApp?.menus || []

  const [reminders, setReminders] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) return <NoAccess message={message.view} />

  /* ================= API ================= */

  const fetchReminders = async () => {
  try {
    setLoading(true)
    const res = await axiosInstance.post(`/student-fee-remainders/branch`, {
      branchId: BRANCH_ID,
      userId: null,
    })
    setReminders(res.data?.data || res.data || [])
  } catch (err) {
    console.error('Fetch fee reminders failed:', err)
    showToast.error('Failed to load fee reminders')
  } finally {
    setLoading(false)
  }
}

  useEffect(() => {
    fetchReminders()
  }, [])

  /* ================= NAVIGATION ================= */

  const openAddPage = () => {
    navigate('/fees/fee-reminder/add', { state: { menus } })
  }

  const openEditPage = (row) => {
  navigate(`/fees/fee-reminder/edit/${row.studentfeeremainderid}`, {
    state: { menus, recordData: row },
  })
}

  const openViewPage = (row) => {
    navigate(`/fees/fee-reminder/view/${row.id || row.Id}`, {
      state: { menus, recordData: row },
    })
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    console.log('Row data:', row)
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'This fee reminder will be permanently deleted.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
     await axiosInstance.get(`/student-fee-remainders/delete/${row.studentfeeremainderid}`)
      showToast.success('Fee reminder deleted successfully')
      await fetchReminders()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error('Failed to delete fee reminder')
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredReminders = reminders.filter(
    (item) =>
      item.admno?.toLowerCase().includes(search.toLowerCase()) ||
      item.reminderhead?.toLowerCase().includes(search.toLowerCase()) ||
      item.accyear?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: 'Sl No',
      align: 'left',
      width: '80px',
    },
    {
      key: 'accyear',
      label: 'Academic Year',
    },
    {
      key: 'admno',
      label: 'Admission No',
    },
    {
      key: 'reminderhead',
      label: 'Reminder Head',
    },
    {
      key: 'notes',
      label: 'Notes',
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      width: '100px',
      render: (value) =>
        value ? (
          <span className="px-2 py-1 text-xs font-semibold text-green-800 bg-green-100 rounded-full">
            Active
          </span>
        ) : (
          <span className="px-2 py-1 text-xs font-semibold text-red-800 bg-red-100 rounded-full">
            Inactive
          </span>
        ),
    },
  ]

  const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={15} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: openEditPage,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={15} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
  }] : []),
]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.fees')}
        subTitle="Fee Reminders"
        actionButtons={canAdd ? [{ label: 'New', onClick: openAddPage }] : []}
        search={{
          placeholder: 'Search by Adm No, Reminder Head...',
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
          emptyMessage="No fee reminders found."
        />
      </div>
    </>
  )
}

export default FeeReminder