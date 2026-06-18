import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = { District: '' }

const DistrictFormModal = ({
  isOpen,
  mode = 'add',
  editData = null,
  branchId = 1,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const userId = useSelector(
  (state) => state.auth?.userData?.id || 0
)

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const isReadOnly = mode === 'view'

  /* ========== Sync form when modal opens / editData changes ========== */

  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({ District: editData.District || '' })
    } else {
      setFormData(INITIAL_FORM)
    }

    setErrors({})
  }, [isOpen, mode, editData])

  /* ========== Handlers ========== */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  /* ========== Validation ========== */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.District.trim()) {
      newErrors.District = t('common.validation.required', {
        field: t('districtPage.form.district'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createDistrict = async () => {
    return axiosInstance.post('/save-district', {
      District: formData.District.trim(),
      branchId,
      CreatedUser: Number(userId),
    })
  }

  const updateDistrict = async () => {
    const id = editData?.DistrictId || editData?.id
    return axiosInstance.post(`/update-district/${id}`, {
      District: formData.District.trim(),
      branchId,
      ModifiedUser: Number(userId),
    })
  }

  /* ========== Save ========== */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createDistrict()
        showToast.success(t('districtPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateDistrict()
        showToast.success(t('districtPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save district failed:', err)

      const serverMsg =
        err?.response?.data?.message || t('districtPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`districtPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('districtPage.form.district')}
        value={formData.District}
        readOnly={isReadOnly}
        required
        error={errors.District}
        onChange={(e) => handleChange('District', e.target.value)}
      />
    </Modal>
  )
}

export default DistrictFormModal