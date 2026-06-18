import React, { useEffect, useState, useCallback, useMemo } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import { useSelector } from 'react-redux'

const STATUS_COLORS = {
  Scheduled: 'bg-blue-100 text-blue-800',
  Completed:  'bg-green-100 text-green-800',
  Cancelled:  'bg-red-100  text-red-700',
}

const AppointmentRegister = () => {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading]           = useState(false)
  const [search, setSearch]             = useState('')
  const { canAdd, canEdit, canDelete, canView, message, 
        loading: permLoading, fetched: permFetched } = usePermission('appointments')

  const { t }    = useTranslation()
  const navigate = useNavigate()

  const branchId = useSelector(
    (state) => state.auth?.userData?.branchId || state.auth?.user?.branchId || 1
  )

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  /* ─── FETCH ─── */

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/get-all-appointmentregister/${branchId}`)
      const data = res.data?.data || res.data || []
      setAppointments(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch appointments failed:', err)
      const msg =
        err?.response?.status === 404
          ? 'Appointment API not found (404) — confirm the backend route is deployed.'
          : err?.response?.data?.message || 'Failed to fetch appointment records'
      showToast.error(msg)
    } finally {
      setLoading(false)
    }
  }, [branchId])

  useEffect(() => {
    fetchAppointments()
  }, [fetchAppointments])

  /* ─── NAVIGATION ─── */

  const handleAdd  = ()    => navigate('/appointment-register/new')
  const handleEdit = (row) => {
    const id =
      row.appointmentsRegisterId ??
      row.AppointmentsRegisterId ??
      row.appointmentRegisterId  ??
      row.AppointmentRegisterId  ??
      row.id
    navigate(`/appointment-register/edit/${id}`)
  }

  /* ─── DELETE ─── */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this appointment record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id =
        row.appointmentsRegisterId ??
        row.AppointmentsRegisterId ??
        row.appointmentRegisterId  ??
        row.AppointmentRegisterId  ??
        row.id
      await axiosInstance.get(`/delete-appointmentregister/${id}/${branchId}`)
      showToast.success('Appointment deleted successfully')
      await fetchAppointments()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete appointment')
    } finally {
      setLoading(false)
    }
  }

  /* ─── SEARCH ─── */

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return appointments
    return appointments.filter((item) =>
      item.visitorName?.toLowerCase().includes(q)  ||
      item.Phone?.toLowerCase().includes(q)        ||
      item.staff_id?.toLowerCase().includes(q)     ||
      item.purpose?.toLowerCase().includes(q)      ||
      item.status?.toLowerCase().includes(q)       ||
      item.meeting_date?.toLowerCase().includes(q)
    )
  }, [search, appointments])

  /* ─── HELPERS ─── */

  const formatDate = (value) => {
    if (!value) return '-'
    if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      const [d, m, y] = value.split('-')
      return `${d}-${new Date(`${y}-${m}-${d}`).toLocaleString('en-GB', { month: 'short' })}-${y}`
    }
    const d = new Date(value)
    if (isNaN(d)) return value
    return d
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      .replace(/ /g, '-')
  }

  const formatTime = (value) => {
    if (!value) return '-'
    const d = new Date(value)
    if (isNaN(d)) return value
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  }

  /* ─── COLUMNS ─── */

  const columns = [
    { key: 'SNo',         label: 'Sl No',       width: '70px',  align: 'center' },
    { key: 'visitorName', label: 'Visitor Name', width: '160px' },
    { key: 'Phone',       label: 'Phone',        width: '130px', align: 'center' },
    { key: 'staff_id',    label: 'Staff',        width: '150px' },
    {
      key: 'meeting_date',
      label: 'Meeting Date',
      width: '130px',
      align: 'center',
      render: (value) => formatDate(value),
    },
    {
      key: 'meeting_time',
      label: 'Meeting Time',
      width: '120px',
      align: 'center',
      render: (value) => formatTime(value),
    },
    { key: 'purpose', label: 'Purpose', width: '160px' },
    {
      key: 'status',
      label: 'Status',
      width: '120px',
      align: 'center',
      render: (value) => {
        const cls = STATUS_COLORS[value] || 'bg-gray-100 text-gray-700'
        return (
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
            {value || '-'}
          </span>
        )
      },
    },
  ]

 const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: handleEdit,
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

  /* ─── RENDER ─── */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle="Appointment Register"
       actionButtons={[
  ...(canAdd ? [{
    label: 'New Appointment',
    onClick: handleAdd,
    variant: 'primary',
            icon: (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            ),
              
            }] : []),
          {
            label: 'Refresh',
            onClick: fetchAppointments,
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            ),
          },
        ]}
        search={{
          placeholder: 'Search by visitor, phone, staff, purpose, status...',
          value: search,
          onChange: setSearch,
        }}
      />

      <ContentTable
        columns={columns}
        data={filteredAppointments.map((item, i) => ({ ...item, SNo: i + 1 }))}
        actions={actions}
        loading={loading}
        emptyMessage="No appointment records found"
      />
    </>
  )
}

export default AppointmentRegister