import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import CasteFormModal from './CasteFormModal'   // ← new reusable modal

const BRANCH_ID = 1

const Caste = () => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const [castes, setCastes] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('caste')
  const [mode, setMode] = useState('add')           // 'add' | 'edit' | 'view'
  const [selectedRow, setSelectedRow] = useState(null)

  /* ================= API ================= */

  const fetchCastes = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/castes', {
  branchId: Number(BRANCH_ID),
  userId: null,
})
      setCastes(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch castes failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

 useEffect(() => {
  fetchCastes()
}, [fetchCastes])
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

  /* ================= SAVE (called by CasteFormModal) ================= */

  const handleSave = async (payload, currentMode) => {
    if (isSaving) return

    try {
      setIsSaving(true)

      if (currentMode === 'add') {
        await axiosInstance.post('/save-caste', {
          Caste: payload.Caste,
          branchId: BRANCH_ID,
          CreatedUser: null,
        })
      }

      if (currentMode === 'edit') {
        await axiosInstance.post(
          `/update-caste/${selectedRow.CasteId || selectedRow.id}`,
          {
            Caste: payload.Caste,
            branchId: BRANCH_ID,
            ModifiedUser: null,
          }
        )
      }

      showToast.success(
        t(`castePage.toast.${currentMode === 'add' ? 'added' : 'updated'}`)
      )

      await fetchCastes()
      closeModal()
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('castePage.toast.error'))
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('castePage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-caste/${row.CasteId || row.id}`)
      showToast.success(t('castePage.toast.deleted'))
      await fetchCastes()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('castePage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredCastes = castes.filter((item) =>
    item.Caste?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'left',
      width: '60px',
    },
    { key: 'Caste', label: t('castePage.table.caste') },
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
        subTitle={t('castePage.title')}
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
          data={filteredCastes}
          actions={actions}
          loading={loading}
          emptyMessage={t('castePage.empty')}
        />
      </div>

      {/* ✅ Reusable modal — zero form logic in this file */}
      <CasteFormModal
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

export default Caste