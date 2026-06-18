import React, { useEffect, useState, useCallback } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
// import CourierRegisterFormModal from './CourierRegisterFormModal'
import CourierRegisterFormModal from './Courierregisterformmodal'
import { useSelector } from 'react-redux'


const CourierRegister = () => {
  const selectedBranchId =
  useSelector((state) => state.auth?.userData?.branchId) || 1
  const { canAdd, canEdit, canDelete, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('courier')
  const [couriers, setCouriers]     = useState([])
  const [loading, setLoading]       = useState(false)
  const [search, setSearch]         = useState('')

  /* modal state */
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode]               = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  /* ================= FETCH ================= */

  const fetchCouriers = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get(
  `/get-all-couriersregister/${selectedBranchId}`
)
      const data = res.data?.data || res.data || []
      setCouriers(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch couriers failed:', err)
      showToast.error('Failed to fetch courier register')
    } finally {
      setLoading(false)
    }
  }, [selectedBranchId])

  useEffect(() => {
    fetchCouriers()
  }, [fetchCouriers])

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
      title: 'Are you sure?',
      text: 'Delete this courier record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.couriersRegisterId ?? row.CourierRegisterId
await axiosInstance.get(
  `/delete-couriersregister/${id}`
)
      showToast.success('Courier record deleted successfully')
      await fetchCouriers()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete courier record')
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredCouriers = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return couriers
    return couriers.filter(
      (item) =>
        item.sender_name?.toLowerCase().includes(q)      ||
        item.courier_company?.toLowerCase().includes(q)  ||
        item.tracking_number?.toLowerCase().includes(q)  ||
        item.received_by?.toLowerCase().includes(q)      ||
        item.delivered_to?.toLowerCase().includes(q)     ||
        item.status?.toLowerCase().includes(q)
    )
  }, [search, couriers])

  /* ================= COLUMNS ================= */

  const columns = [
    { key: 'SNo',             label: 'Sl No',           width: '70px',  align: 'center' },
    { key: 'sender_name',     label: 'Sender Name',     width: '150px' },
    { key: 'courier_company', label: 'Courier Company', width: '150px' },
    { key: 'tracking_number', label: 'Tracking No',     width: '140px' },
    { key: 'received_date',   label: 'Received Date',   width: '130px', align: 'center',
      render: (value) => {
        if (!value) return '-'
        const d = new Date(value)
        return d.toLocaleDateString('en-GB', {
          day: '2-digit', month: 'short', year: 'numeric',
        }).replace(/ /g, '-')
      },
    },
    { key: 'received_by',     label: 'Received By',     width: '140px' },
    { key: 'delivered_to',    label: 'Delivered To',    width: '140px' },
    { key: 'status',          label: 'Status',          width: '110px', align: 'center' },
    { key: 'remarks',         label: 'Remarks',         width: '160px' },
  ]

  const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: openEditModal,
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

  /* ================= RENDER ================= */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle="Courier Register"
        actionButtons={[
  ...(canAdd ? [{
    label: 'New Courier',
    onClick: openAddModal,
    variant: 'primary',
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
      </svg>
    ),
  }] : []),
  {
    label: 'Refresh',
    onClick: fetchCouriers,
    disabled: loading,
    variant: 'outline',
    icon: (
      <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
  },
]}
        search={{
          placeholder: 'Search by sender, company, tracking, status...',
          value: search,
          onChange: setSearch,
        }}
      />

      <ContentTable
        columns={columns}
        data={filteredCouriers.map((item, i) => ({ ...item, SNo: i + 1 }))}
        actions={actions}
        loading={loading}
        emptyMessage="No courier records found"
      />

      <CourierRegisterFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={selectedBranchId}
        onClose={closeModal}
        onSuccess={fetchCouriers}
      />
    </>
  )
}

export default CourierRegister