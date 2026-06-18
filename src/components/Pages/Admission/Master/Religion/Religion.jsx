import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'

import Navbar from '../../../../Common/Navbar'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import ReligionFormModal from './ReligionFormModal'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const Religion = () => {
  const { t } = useTranslation()

  const userId = useSelector(
  (state) => state.auth?.userData?.id || 0
)

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const [religions, setReligions] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Modal control — parent only manages open/close + which row
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { 
  canAdd, 
  canEdit, 
  canDelete, 
  canView, 
  message, 
  loading: permLoading, 
  fetched: permFetched 
} = usePermission('religion')
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  /* ================= FETCH ================= */

 const fetchReligions = useCallback(async () => {
  try {
    setLoading(true)

    const res = await axiosInstance.post('/religions', {
      branchId: Number(BRANCH_ID),
      userId: null,
    })

    setReligions(res.data?.data || res.data || [])
  } catch (err) {
    console.error('Fetch religions failed:', err)
  } finally {
    setLoading(false)
  }
}, [userId])

  useEffect(() => {
  fetchReligions()
}, [fetchReligions])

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

  /* ================= SEARCH + SNo ================= */

  const filteredReligions = useMemo(() => {
    const query = search.trim().toLowerCase()

    return religions
      .map((item, index) => ({ ...item, SNo: index + 1 }))
      .filter((item) => {
        if (!query) return true
        return (
          item.SNo.toString().includes(query) ||
          item.Religion?.toLowerCase().includes(query)
        )
      })
  }, [religions, search])

  /* ================= MODAL OPENERS ================= */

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

  // Called by ReligionFormModal after successful save/update
  const handleSuccess = () => {
    fetchReligions()
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('religionPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(
        `/delete-religion/${row.ReligionId || row.id}`
      )
      showToast.success(t('religionPage.toast.deleted'))
      await fetchReligions()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('religionPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'center',
      width: '60px',
    },
    { key: 'Religion', label: t('religionPage.table.religion') },
  ]

const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: openEditModal,
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
    }] : []),
  ]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.admission')}
        subTitle={t('religionPage.title')}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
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
          data={filteredReligions}
          actions={actions}
          loading={loading}
          emptyMessage={t('religionPage.empty')}
        />
      </div>

      {/* Self-contained modal — handles its own form + API */}
      <ReligionFormModal
  isOpen={isModalOpen}
  mode={mode}
  initialData={selectedRow}
  branchId={BRANCH_ID}
  userId={null}
  onClose={closeModal}
  onSuccess={handleSuccess}
/>
    </>
  )
}

export default Religion