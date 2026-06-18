import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import Navbar from '../../../../Common/Navbar'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { showToast } from '../../../../../utils/toast'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import CategoryFormModal from './CategoryFormModal'  // ← new reusable modal

const BRANCH_ID = 1

const Category = () => {
  const { t } = useTranslation()

  const userId = useSelector((state) => state.auth.userData.id)

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  /* ================= STATE ================= */

  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('category')
  const [mode, setMode] = useState('add')       // 'add' | 'edit' | 'view'
  const [selectedRow, setSelectedRow] = useState(null)

  /* ================= API ================= */

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/religioncategories', {
  branchId: Number(BRANCH_ID),
  userId: null,
})
      setCategories(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Error fetching categories:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
  fetchCategories()
}, [fetchCategories])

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

  /* ================= SAVE (called by CategoryFormModal) ================= */

  const handleSave = async (payload, currentMode) => {
    if (isSaving) return

    try {
      setIsSaving(true)

      if (currentMode === 'add') {
        await axiosInstance.post('/save-religioncategory', {
          ReligionCategory: payload.ReligionCategory,
          branchId: BRANCH_ID,
          CreatedUser: null,
        })
      }

      if (currentMode === 'edit') {
        await axiosInstance.post(
          `/update-religioncategory/${selectedRow.ReligionCategoryId}`,
          {
            ReligionCategory: payload.ReligionCategory,
            branchId: BRANCH_ID,
            ModifiedUser: null,
          }
        )
      }

      showToast.success(
        t(
          currentMode === 'add'
            ? 'common.messages.addSuccess'
            : 'common.messages.updateSuccess',
          { item: t('categoryPage.title') }
        )
      )

      await fetchCategories()
      closeModal()
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('categoryPage.confirm.delete', {
        item: t('categoryPage.title'),
      }),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(
        `/delete-religioncategory/${row.ReligionCategoryId}`
      )
      showToast.success(
        t('common.messages.deleteSuccess', { item: t('categoryPage.title') })
      )
      await fetchCategories()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredCategories = categories.filter((item) =>
    item.ReligionCategory?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'left',
      width: '60px',
    },
    {
      key: 'ReligionCategory',
      label: t('categoryPage.table.category'),
      align: 'left',
    },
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
        subTitle={t('categoryPage.title')}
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
          data={filteredCategories}
          actions={actions}
          loading={loading}
          emptyMessage={t('categoryPage.empty')}
        />
      </div>

      {/* ✅ Reusable modal — zero form logic in this file */}
      <CategoryFormModal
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

export default Category