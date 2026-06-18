import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const ReligionFormModal = ({
  isOpen,
  mode = 'add',       // 'add' | 'edit' | 'view'
  initialData = null,  // row data for edit/view (must contain ReligionId or id)
  onClose,
  onSuccess,           // callback after successful save/update
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const isReadOnly = mode === 'view'

  /* ================= INTERNAL STATE ================= */

  const [formData, setFormData] = useState({ Religion: '' })
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  /* ================= RESET FORM WHEN MODAL OPENS ================= */

  useEffect(() => {
    if (!isOpen) return

    if ((mode === 'edit' || mode === 'view') && initialData) {
      setFormData({ Religion: initialData.Religion || '' })
    } else {
      setFormData({ Religion: '' })
    }

    setErrors({})
    setIsSaving(false)
  }, [isOpen, mode, initialData])

  /* ================= HANDLER ================= */

  const handleChange = useCallback((value) => {
    setFormData({ Religion: value })
    setErrors((prev) => ({ ...prev, Religion: '' }))
  }, [])

  /* ================= VALIDATION ================= */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.Religion.trim()) {
      newErrors.Religion = t('common.validation.required', {
        field: t('religionPage.form.religion'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ================= API CALLS ================= */

  const createReligion = async () => {
    await axiosInstance.post('/save-religion', {
      Religion: formData.Religion.trim(),
      branchId: BRANCH_ID,
      CreatedUser: String(userId || 'teacher'),
    })
  }

  const updateReligion = async () => {
    const religionId = initialData?.ReligionId || initialData?.id

    await axiosInstance.post(`/update-religion/${religionId}`, {
      Religion: formData.Religion.trim(),
      branchId: BRANCH_ID,
      ModifiedUser: String(userId || 'teacher'),
    })
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || isReadOnly) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createReligion()
        showToast.success(t('religionPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateReligion()
        showToast.success(t('religionPage.toast.updated'))
      }

      onSuccess?.()
      onClose?.()
    } catch (err) {
      console.error('Religion save failed:', err)

      const serverMsg = err?.response?.data?.message
      if (serverMsg) {
        showToast.error(serverMsg)
      } else {
        showToast.error(t('religionPage.toast.error'))
      }
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= RENDER ================= */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`religionPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('religionPage.form.religion')}
        value={formData.Religion}
        readOnly={isReadOnly}
        required
        error={errors.Religion}
        onChange={(e) => handleChange(e.target.value)}
      />
    </Modal>
  )
}

export default ReligionFormModal