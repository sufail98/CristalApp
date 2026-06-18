import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = { Place: '' }

const PlaceFormModal = ({
  isOpen,
  mode = 'add',
  editData = null,
  branchId = 1,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const isReadOnly = mode === 'view'

  /* ========== Sync form when modal opens / editData changes ========== */

  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({ Place: editData.Place || '' })
    } else {
      setFormData(INITIAL_FORM)
    }

    setErrors({})
  }, [isOpen, mode, editData])

  /* ========== Handlers ========== */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [userId])

  /* ========== Validation ========== */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.Place.trim()) {
      newErrors.Place = t('common.validation.required', {
        field: t('placePage.form.place'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createPlace = async () => {
    return axiosInstance.post('/save-place', {
      Place: formData.Place.trim(),
      branchId,
      CreatedUser: String(userId || 'student'),
    })
  }

  const updatePlace = async () => {
    const id = editData?.PlaceId || editData?.id
    return axiosInstance.post(`/update-place/${id}`, {
      Place: formData.Place.trim(),
      branchId,
      ModifiedUser: String(userId || 'parent'),
    })
  }

  /* ========== Save ========== */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createPlace()
        showToast.success(t('placePage.toast.added'))
      }

      if (mode === 'edit') {
        await updatePlace()
        showToast.success(t('placePage.toast.updated'))
      }

      onSuccess?.()   // let parent refresh data
      onClose()       // close modal
    } catch (err) {
      console.error('Save place failed:', err)

      const serverMsg =
        err?.response?.data?.message || t('placePage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`placePage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('placePage.form.place')}
        value={formData.Place}
        readOnly={isReadOnly}
        required
        error={errors.Place}
        onChange={(e) => handleChange('Place', e.target.value)}
      />
    </Modal>
  )
}

export default PlaceFormModal