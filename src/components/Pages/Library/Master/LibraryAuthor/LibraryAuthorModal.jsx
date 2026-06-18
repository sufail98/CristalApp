import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = {
  AuthorName: '',
  Narration: '',
}

const LibraryAuthorModal = ({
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
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const isReadOnly = mode === 'view'

  /* ── Sync form when modal opens / editData changes ── */
  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({
        AuthorName: editData.AuthorName || '',
        Narration: editData.Narration || '',
      })
    } else {
      setFormData(INITIAL_FORM)
    }

    setErrors({})
  }, [isOpen, mode, editData])

  /* ── Handlers ── */
  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  /* ── Validation ── */
  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.AuthorName.trim()) {
      newErrors.AuthorName = 'Author name is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  /* ── API calls ── */
  const createAuthor = () =>
    axiosInstance.post('/save-libraryauthor', {
      AuthorName: formData.AuthorName.trim(),
      Narration: formData.Narration.trim(),
      branchId: String(branchId),
      CreatedUser: String(userId),
    })

  const updateAuthor = () => {
    const id = editData?.AuthorId || editData?.id

    return axiosInstance.post(`/update-libraryauthor/${id}`, {
      AuthorName: formData.AuthorName.trim(),
      Narration: formData.Narration.trim(),
      branchId: String(branchId),
      ModifiedUser: String(userId),
    })
  }

  /* ── Save ── */
  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createAuthor()
        showToast.success('Library author created successfully')
      }

      if (mode === 'edit') {
        await updateAuthor()
        showToast.success('Library author updated successfully')
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save library author failed:', err)
      showToast.error(
        err?.response?.data?.message || 'Failed to save library author'
      )
    } finally {
      setIsSaving(false)
    }
  }

  /* ── Render ── */
  return (
    <Modal
      isOpen={isOpen}
      title={
        mode === 'add'
          ? 'Add Library Author'
          : mode === 'edit'
          ? 'Edit Library Author'
          : 'Library Author'
      }
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label="Author Name"
        value={formData.AuthorName}
        readOnly={isReadOnly}
        required
        error={errors.AuthorName}
        onChange={(e) => handleChange('AuthorName', e.target.value)}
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

export default LibraryAuthorModal