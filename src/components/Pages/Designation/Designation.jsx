// src/components/pages/Master/Designation/Designation.jsx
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

// Constants

// Initial Form State
const initialFormData = {
  designationName: '',
  narration: '',
}

const Designation = () => {
  // Data State
  const [designations, setDesignations] = useState([])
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

  // Permission flags
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('designation')

  const { t } = useTranslation()
  const formRef = useRef(null)
  const firstFieldRef = useRef(null)

  // Menu Configuration
  const masterApp = apps.find((app) => app.url === '/Master' || app.url === '/master')
  const menus = masterApp?.menus || []

  // Computed
  const isReadOnly = mode === 'view'

  /* ================= API CALLS ================= */

  const fetchDesignations = async () => {
    if (!branchId) return
    try {
      setLoading(true)
      const res = await axiosInstance.post('/designations', {
            branchId: branchId,
            userId: null,
          })
      const data = res?.data || []
      setDesignations(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch Designation ERROR:', err?.response?.data || err)
      showToast.error(t('menus.designation.toast.fetchError') || 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const fetchDesignationById = async (id) => {
    try {
      setIsLoadingEdit(true)
      const res = await axiosInstance.get(`/designation/${id}`)
      return res.data?.data || res.data
    } catch (err) {
      console.error('Fetch designation by ID failed:', err)
      return null
    } finally {
      setIsLoadingEdit(false)
    }
  }

  useEffect(() => {
    if (branchId) {
      fetchDesignations()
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
      designationName: row.designationName || '',
      narration: row.narration || '',
    })

    setIsModalOpen(true)
  }

  const openViewModal = (row) => {
    setMode('view')
    setSelectedRow(row)
    setErrors({})

    setFormData({
      designationName: row.designationName || '',
      narration: row.narration || '',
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
    fetchDesignations()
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

    if (!formData.designationName.trim()) {
      newErrors.designationName = t('common.validation.required') || 'Designation name is required'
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
        designationName: formData.designationName.trim(),
        narration: formData.narration.trim(),
        leaveDays: 2,
        advancePercentage: 2,
        branchId: branchId,
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-designation', {
          ...payload,
          CreatedUserId: String(userId),
        })
        showToast.success(t('menus.designation.toast.added') || 'Designation Added Successfully')
      }

      if (mode === 'edit') {
        const id = selectedRow.designationId || selectedRow.id
        await axiosInstance.post(`/update-designation/${id}`, {
          ...payload,
          ModifiedUserId: String(userId),
        })
        showToast.success(t('menus.designation.toast.updated') || 'Designation Updated Successfully')
      }

      handleModalSuccess()
    } catch (err) {
      console.error('Save Designation ERROR:', err?.response?.data || err)
      const errorMessage = err?.response?.data?.message || err?.response?.data?.error || err?.message || t('menus.designation.toast.error') || 'Save failed'
      showToast.error(errorMessage)
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title') || 'Are you sure?',
      text: t('menus.designation.confirm.delete') || 'Delete this Designation?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete') || 'Delete',
      cancelButtonText: t('common.actions.cancel') || 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.designationId || row.id
      await axiosInstance.get(`/delete-designation/${id}`)
      showToast.success(t('menus.designation.toast.deleted') || 'Deleted Successfully')
      await fetchDesignations()
    } catch (err) {
      console.error('Delete ERROR:', err?.response?.data || err)
      const errorMessage = err.response?.data?.message
      const finalMessage = errorMessage?.toLowerCase().includes('foreign key violation')
        ? t('common.errors.foreignKey') || 'Cannot delete: This record is linked to other data'
        : errorMessage || t('menus.designation.toast.error') || 'Delete failed'
      showToast.error(finalMessage)
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredDesignations = useMemo(() => {
    return designations
      .filter((item) => {
        if (!search) return true
        const searchLower = search.toLowerCase()
        return (
          item.designationName?.toLowerCase().includes(searchLower) ||
          item.narration?.toLowerCase().includes(searchLower)
        )
      })
      .map((item, index) => ({ ...item, SNo: index + 1 }))
  }, [designations, search])

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo') || 'Sl No', width: '80px' },
    { key: 'designationName', label: t('menus.designation.table.name') || 'Designation', width: '200px' },
    { key: 'narration', label: t('menus.designation.table.narration') || 'Narration' },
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
        subTitle={t('menus.designation.title') || 'Designation'}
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
          data={filteredDesignations}
          actions={actions}
          loading={loading}
          emptyMessage={t('menus.designation.empty') || 'No designations found'}
        />
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        title={
          mode === 'add'
            ? t('menus.designation.modal.add') || 'Add Designation'
            : mode === 'edit'
            ? t('menus.designation.modal.edit') || 'Edit Designation'
            : t('menus.designation.modal.view') || 'View Designation'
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
            {/* Designation Name */}
            <TextInput
              ref={firstFieldRef}
              label={t('menus.designation.form.name') || 'Designation Name'}
              value={formData.designationName}
              readOnly={isReadOnly}
              required
              error={errors.designationName}
              onChange={(e) => handleChange('designationName', e.target.value)}
              placeholder={t('menus.designation.form.namePlaceholder') || 'Enter designation name'}
            />

            {/* Narration */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">
                {t('common.narration') || 'Narration'}
              </label>
              <textarea
                value={formData.narration}
                readOnly={isReadOnly}
                rows={3}
                className={`border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 border-gray-300 resize-none ${
                  isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                }`}
                onChange={(e) => handleChange('narration', e.target.value)}
                placeholder={t('menus.designation.form.narrationPlaceholder') || 'Enter narration...'}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export default Designation