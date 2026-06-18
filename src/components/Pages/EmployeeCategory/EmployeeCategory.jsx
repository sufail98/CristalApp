// src/components/pages/employee/EmployeeCategory.jsx
import React, { useEffect, useState, useMemo, useRef } from 'react'
import ContentTable from '../../Common/LayOut/ContentTable'
import Navbar from '../../Common/Navbar'
import Modal from '../../Common/Modal'
import TextInput from '../../Common/LayOut/Textinput'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../utils/axiosConfig'
import { showToast } from '../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../utils/menuData'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'
import { useDispatch, useSelector } from "react-redux";

// Constants - Replace with your actual values or get from localStorage/context


// Initial Form State
const initialFormData = {
  EmployeeCategory: '',
  Narration: '',
}

const EmployeeCategory = () => {
  // Data State
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingEdit, setIsLoadingEdit] = useState(false)
  const [errors, setErrors] = useState({})

  // Form State
  const [formData, setFormData] = useState(initialFormData)

  // Use constants instead of Redux
  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  // Permission flags - set to true or implement your own permission logic
 const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('employeecategory')

  const { t } = useTranslation()
  const formRef = useRef(null)
  const firstFieldRef = useRef(null)

  // Menu Configuration
  const masterApp = apps.find((app) => app.url === '/Master' || app.url === '/master')
  const menus = masterApp?.menus || []

  // Computed
  const isReadOnly = mode === 'view'

  /* ================= API CALLS ================= */

  const fetchCategories = async () => {
    if (!branchId) return
    try {
      setLoading(true)
      const res = await axiosInstance.post('/employeecategories', {
            branchId: branchId,
            userId: null,
          })
      const data = res?.data || []
      setCategories(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch EmployeeCategory ERROR:', err?.response?.data || err)
      showToast.error(t('menus.employeeCategory.toast.fetchError') || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const fetchCategoryById = async (id) => {
    try {
      setIsLoadingEdit(true)
      const res = await axiosInstance.get(`/employeecategory/${id}`)
      return res.data?.data || res.data
    } catch (err) {
      console.error('Fetch category by ID failed:', err)
      return null
    } finally {
      setIsLoadingEdit(false)
    }
  }

  useEffect(() => {
    if (branchId) {
      fetchCategories()
    }
  }, [branchId])

  /* ================= KEYBOARD SHORTCUTS ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+C - Create New
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        const selectedText = window.getSelection()?.toString()
        if (selectedText && selectedText.length > 0) return

        const activeElement = document.activeElement
        const isInputField = activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA'

        if (isInputField) {
          const { selectionStart, selectionEnd } = activeElement
          if (selectionStart !== selectionEnd) return
        }

        e.preventDefault()
        e.stopPropagation()

        if (isModalOpen) return
        if (!canAdd) return

        openAddModal()
        return
      }

      // Ctrl+S - Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && isModalOpen) {
        e.preventDefault()
        if (!isReadOnly) {
          handleSave()
        }
        return
      }

      // Escape - Close Modal
      if (e.key === 'Escape' && isModalOpen) {
        e.preventDefault()
        closeModal()
        return
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [isModalOpen, formData, canAdd, isReadOnly])

  /* ================= MODAL HANDLERS ================= */

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setFormData(initialFormData)
    setErrors({})
    setIsModalOpen(true)

    // Focus on first field
    setTimeout(() => {
      firstFieldRef.current?.focus()
    }, 100)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setErrors({})

    setFormData({
      EmployeeCategory: row.EmployeeCategory || '',
      Narration: row.Narration || '',
    })

    setIsModalOpen(true)
  }

  const openViewModal = (row) => {
    setMode('view')
    setSelectedRow(row)
    setErrors({})

    setFormData({
      EmployeeCategory: row.EmployeeCategory || '',
      Narration: row.Narration || '',
    })

    setIsModalOpen(true)
  }

  const closeModal = () => {
    if (!isSaving && !isLoadingEdit) {
      setIsModalOpen(false)
      setSelectedRow(null)
      setFormData(initialFormData)
      setErrors({})
    }
  }

  const handleModalSuccess = () => {
    fetchCategories()
    closeModal()
  }

  /* ================= FORM HANDLERS ================= */

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))

    // Clear error
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}

    if (!formData.EmployeeCategory.trim()) {
      newErrors.EmployeeCategory = t('common.validation.required') || 'Employee Category is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || isReadOnly) return

    if (!validateForm()) return

    if (!userId) {
      showToast.error(t('common.errors.sessionExpired') || 'User session expired. Please login again.')
      return
    }

    if (!branchId) {
      showToast.error(t('common.errors.branchNotSelected') || 'Branch not selected. Please login again.')
      return
    }

    try {
      setIsSaving(true)

      const payload = {
        EmployeeCategory: formData.EmployeeCategory.trim(),
        Narration: formData.Narration.trim(),
        branchId: branchId,
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-employeecategory', {
          ...payload,
          CreatedUser: String(userId),
        })
        showToast.success(t('menus.employeeCategory.toast.added') || 'Employee Category Added Successfully')
      }

      if (mode === 'edit') {
        const id = selectedRow.EmployeeCategoryId || selectedRow.id
        await axiosInstance.post(`/update-employeecategory/${id}`, {
          ...payload,
          ModifiedUser: String(userId),
        })
        showToast.success(t('menus.employeeCategory.toast.updated') || 'Employee Category Updated Successfully')
      }

      handleModalSuccess()
    } catch (err) {
      console.error('Save EmployeeCategory ERROR:', err?.response?.data || err)
      const errorMessage = err?.response?.data?.message || err?.response?.data?.error || err?.message || t('menus.employeeCategory.toast.error') || 'Save failed'
      showToast.error(errorMessage)
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title') || 'Are you sure?',
      text: t('menus.employeeCategory.confirm.delete') || 'Delete this Employee Category?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete') || 'Delete',
      cancelButtonText: t('common.actions.cancel') || 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.EmployeeCategoryId || row.id
      await axiosInstance.get(`/delete-employeecategory/${id}`)
      showToast.success(t('menus.employeeCategory.toast.deleted') || 'Deleted Successfully')
      await fetchCategories()
    } catch (err) {
      console.error('Delete ERROR:', err?.response?.data || err)
      const errorMessage = err.response?.data?.message
      const finalMessage = errorMessage?.toLowerCase().includes('foreign key violation')
        ? t('common.errors.foreignKey') || 'Cannot delete: This record is linked to other data'
        : errorMessage || t('menus.employeeCategory.toast.error') || 'Delete failed'
      showToast.error(finalMessage)
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredCategories = useMemo(() => {
    return categories
      .filter((item) => {
        if (!search) return true
        const searchLower = search.toLowerCase()
        return (
          item.EmployeeCategory?.toLowerCase().includes(searchLower) ||
          item.Narration?.toLowerCase().includes(searchLower)
        )
      })
      .map((item, index) => ({ ...item, SNo: index + 1 }))
  }, [categories, search])

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo') || 'Sl No', width: '60px' },
    { key: 'EmployeeCategory', label: t('menus.employeeCategory.table.category') || 'Employee Category', width: '200px' },
    { key: 'Narration', label: t('menus.employeeCategory.table.narration') || 'Narration' },
  ]

  const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: openEditModal,
      title: 'Edit',
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
      title: 'Delete',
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
        pageTitle={t('apps.employees') || 'Master'}
        subTitle={t('menus.employeeCategory.title') || 'Employee Category'}
        actionButtons={canAdd ? [{
          label: `${t('common.actions.new') || 'New'} (Ctrl+C)`,
          onClick: openAddModal,
        }] : []}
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
          data={filteredCategories}
          actions={actions}
          loading={loading}
          emptyMessage={t('menus.employeeCategory.empty') || 'No employee categories found'}
        />
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        title={
          mode === 'add'
            ? t('menus.employeeCategory.modal.add') || 'Add Employee Category'
            : mode === 'edit'
            ? t('menus.employeeCategory.modal.edit') || 'Edit Employee Category'
            : t('menus.employeeCategory.modal.view') || 'View Employee Category'
        }
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
        width="500px"
      >
        {isLoadingEdit ? (
          <div className="flex justify-center items-center py-8">
            <div className="text-sm text-gray-500">{t('common.loading') || 'Loading...'}</div>
          </div>
        ) : (
          <div className="space-y-4" ref={formRef}>
            {/* Employee Category */}
            <TextInput
              ref={firstFieldRef}
              label={t('menus.employeeCategory.form.category') || 'Employee Category'}
              value={formData.EmployeeCategory}
              readOnly={isReadOnly}
              required
              error={errors.EmployeeCategory}
              onChange={(e) => handleChange('EmployeeCategory', e.target.value)}
              placeholder={t('menus.employeeCategory.form.categoryPlaceholder') || 'Enter employee category'}
            />

            {/* Narration */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">
                {t('common.narration') || 'Narration'}
              </label>
              <textarea
                value={formData.Narration}
                readOnly={isReadOnly}
                rows={3}
                className={`border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 border-gray-300 resize-none ${
                  isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                }`}
                onChange={(e) => handleChange('Narration', e.target.value)}
                placeholder={t('menus.employeeCategory.form.narrationPlaceholder') || 'Enter narration...'}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export default EmployeeCategory