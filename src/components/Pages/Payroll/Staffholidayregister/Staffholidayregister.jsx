import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import StaffHolidayRegisterFormModal from './StaffHolidayRegisterFormModal'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const StaffHolidayRegister = () => {
  const [holidays, setHolidays] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const {
    canAdd,
    canEdit,
    canDelete,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('staffholidayregister')

  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth?.userData?.id || 0)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus = payrollApp?.menus || []

  /* ================= FETCH ================= */

  const fetchHolidays = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/staffholidayregisters', {
        branchId: Number(BRANCH_ID),
        userId: userId || null,
      })
      setHolidays(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch staff holiday register failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchHolidays()
  }, [fetchHolidays])

  /* ================= PERMISSION GUARD ================= */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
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
      text: t('staffHolidayRegisterPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(
        `/delete-staffholidayregisters/${row.holidayId}`
      )
      showToast.success(t('staffHolidayRegisterPage.toast.deleted'))
      await fetchHolidays()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('staffHolidayRegisterPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredHolidays = holidays.filter((item) =>
    item.holidayName?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    {
      key: 'holidayName',
      label: t('staffHolidayRegisterPage.table.holidayName'),
    },
    {
      key: 'date',
      label: t('staffHolidayRegisterPage.table.date'),
    },
    {
      key: 'narration',
      label: t('staffHolidayRegisterPage.table.narration'),
    },
  ]

  const actions = [
    ...(canEdit
      ? [
          {
            label: <FaEdit size={16} />,
            className: 'text-yellow-600 hover:text-yellow-800',
            onClick: openEditModal,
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

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle={t('staffHolidayRegisterPage.title')}
        actionButtons={
          canAdd
            ? [{ label: t('common.actions.new'), onClick: openAddModal }]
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
          data={filteredHolidays}
          actions={actions}
          loading={loading}
          emptyMessage={t('staffHolidayRegisterPage.empty')}
        />
      </div>

      <StaffHolidayRegisterFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        onClose={closeModal}
        onSuccess={fetchHolidays}
      />
    </>
  )
}

export default StaffHolidayRegister