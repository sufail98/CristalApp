import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = {
  CategoryName: '',
  Narration:    '',
}

const LibraryCategoryModal = ({
  isOpen,
  mode = 'add',
  editData = null,
  branchId = 1,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth?.userData?.id || 0)

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors,   setErrors]   = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const isReadOnly = mode === 'view'

  /* ── Sync form when modal opens / editData changes ── */
  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({
        CategoryName: editData.CategoryName || '',
        Narration:    editData.Narration    || '',
      })
    } else {
      setFormData(INITIAL_FORM)
    }

    setErrors({})
  }, [isOpen, mode, editData])

  /* ── Handlers ── */
  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev)   => ({ ...prev, [key]: '' }))
  }, [])

  /* ── Validation ── */
  const validate = useCallback(() => {
    const newErrors = {}
    if (!formData.CategoryName.trim())
      newErrors.CategoryName = 'Category name is required'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  /* ── API calls ── */
  const createCategory = () =>
    axiosInstance.post('/save-librarycategory', {
      CategoryName: formData.CategoryName.trim(),
      Narration:    formData.Narration.trim(),
      branchId:     String(branchId),
      CreatedUser:  String(userId),
    })

  const updateCategory = () => {
    const id = editData?.CategoryId || editData?.id
    return axiosInstance.post(`/update-librarycategory/${id}`, {
      CategoryName:  formData.CategoryName.trim(),
      Narration:     formData.Narration.trim(),
      branchId:      String(branchId),
      ModifiedUser:  String(userId),
    })
  }

  /* ── Save ── */
  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createCategory()
        showToast.success('Library category created successfully')
      }

      if (mode === 'edit') {
        await updateCategory()
        showToast.success('Library category updated successfully')
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save library category failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to save library category')
    } finally {
      setIsSaving(false)
    }
  }

  /* ── Render ── */
  return (
    <Modal
      isOpen={isOpen}
      title={
        mode === 'add'  ? 'Add Library Category'  :
        mode === 'edit' ? 'Edit Library Category' :
                          'Library Category'
      }
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label="Category Name"
        value={formData.CategoryName}
        readOnly={isReadOnly}
        required
        error={errors.CategoryName}
        onChange={(e) => handleChange('CategoryName', e.target.value)}
      />

      <TextInput
        label="Narration"
        value={formData.Narration}
        readOnly={isReadOnly}
        onChange={(e) => handleChange('Narration', e.target.value)}
      />
    </Modal>
  )
}

export default LibraryCategoryModal