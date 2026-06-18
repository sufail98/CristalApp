import React, { useEffect, useState } from 'react'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import FeeMonthForm from './FeeMonthForm'
import ContentTable from '../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

const BRANCH_ID = 1

const FeeMonth = () => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('feemonth')

  const feesApp = apps.find((app) => app.url === '/fees')
  const menus = feesApp?.menus || []

  const [feeMonths, setFeeMonths] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) return <NoAccess message={message.view} />

  /* ================= API ================= */

  const fetchFeeMonths = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(`/feemonths`, {
  branchId: BRANCH_ID,
  userId: null,
})
      setFeeMonths(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch fee months failed:', err)
      showToast.error(t('feeMonthPage.toast.fetchError'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFeeMonths()
  }, [])

  /* ================= MODAL OPEN HELPERS ================= */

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

  /* ================= SAVE (called by FeeMonthForm) ================= */

  const handleSave = async (payload, currentMode) => {
    if (isSaving) return

    try {
      setIsSaving(true)

      if (currentMode === 'add') {
        await axiosInstance.post('/save-feemonth', {
          FeeMonth: payload.FeeMonth,
          OrderNo: payload.OrderNo,
          BusMonth: payload.BusMonth,
          Status: payload.Status,
          branchId: BRANCH_ID,
          userId: null,
          CreatedUser: String(userId || 'admin'),
        })
      }

      if (currentMode === 'edit') {
        await axiosInstance.post(
          `/update-feemonth/${selectedRow.FeeMonthId || selectedRow.id}`,
          {
            FeeMonth: payload.FeeMonth,
            OrderNo: payload.OrderNo,
            BusMonth: payload.BusMonth,
            Status: payload.Status,
            branchId: BRANCH_ID,
            userId: null,
            ModifiedUser: String(userId || 'admin'),
          }
        )
      }

      showToast.success(
        t(
          `feeMonthPage.toast.${
            currentMode === 'add' ? 'added' : 'updated'
          }`
        )
      )

      await fetchFeeMonths()
      closeModal()
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('feeMonthPage.toast.error'))
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('feeMonthPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/feemonth-delete/${row.FeeMonthId || row.id}`, {
  branchId: BRANCH_ID,
  userId: null,
})
      showToast.success(t('feeMonthPage.toast.deleted'))
      await fetchFeeMonths()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('feeMonthPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredFeeMonths = feeMonths.filter((item) =>
    item.FeeMonth?.toLowerCase().includes(search.toLowerCase()) ||
    item.BusMonth?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'left',
      width: '80px',
    },
    {
      key: 'OrderNo',
      label: t('feeMonthPage.table.orderNo'),
      align: 'center',
      width: '120px',
    },
    {
      key: 'FeeMonth',
      label: t('feeMonthPage.table.feeMonth'),
    },
    {
      key: 'BusMonth',
      label: t('common.table.busmonth'),
      align: 'center',
      width: '100px',
    },
    // {
    //   key: 'Status',
    //   label: t('common.table.status'),
    //   align: 'center',
    //   width: '80px',
    //   render: (value) =>
    //     value ? (
    //       <span className="px-2 py-1 text-xs font-semibold text-green-800 bg-green-200 rounded">
    //         {t('common.status.active')}
    //       </span>
    //     ) : (
    //       <span className="px-2 py-1 text-xs font-semibold text-red-800 bg-red-200 rounded">
    //         {t('common.status.inactive')}
    //       </span>
    //     ),
    // },
  ]

const actions = [
  ...(canEdit ? [{ label: <FaEdit size={16} />, className: 'text-yellow-600 hover:text-yellow-800', onClick: openEditModal }] : []),
  ...(canDelete ? [{ label: <FaTrash size={16} />, className: 'text-red-600 hover:text-red-800', onClick: handleDelete }] : []),
]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.fees')}
        subTitle={t('feeMonthPage.title')}
        actionButtons={canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredFeeMonths}
          actions={actions}
          loading={loading}
          emptyMessage={t('feeMonthPage.empty')}
        />
      </div>

      <FeeMonthForm
        isOpen={isModalOpen}
        mode={mode}
        initialData={selectedRow}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      />
    </>
  )
}

export default FeeMonth
