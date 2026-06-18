import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const StateFormModal = ({
  isOpen,
  mode = 'add',        // 'add' | 'edit' | 'view'
  initialData = null,   // row data for edit/view (must contain StateId or id)
  onClose,
  onSuccess,            // callback after successful save/update → parent refreshes list
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const isReadOnly = mode === 'view'

  /* ================= INTERNAL STATE ================= */

  const [formData, setFormData] = useState({ State: '' })
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  /* ================= RESET FORM WHEN MODAL OPENS ================= */

  useEffect(() => {
    if (isOpen) {
      if ((mode === 'edit' || mode === 'view') && initialData) {
        setFormData({ State: initialData.State || '' })
      } else {
        setFormData({ State: '' })
      }
      setErrors({})
      setIsSaving(false)
    }
  }, [isOpen, mode, initialData])

  /* ================= HANDLERS ================= */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  /* ================= VALIDATION ================= */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.State.trim()) {
      newErrors.State = t('common.validation.required', {
        field: t('statePage.form.state'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ================= API CALLS ================= */

  const createState = async () => {
    const payload = {
      State: formData.State.trim(),
      branchId: BRANCH_ID,
      CreatedUser: Number(userId),
    }
    await axiosInstance.post('/save-state', payload)
  }

  const updateState = async () => {
    const stateId = initialData?.StateId || initialData?.id
    const payload = {
      State: formData.State.trim(),
      branchId: BRANCH_ID,
      ModifiedUser: Number(userId),
    }
    await axiosInstance.post(`/update-state/${stateId}`, payload)
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || isReadOnly) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createState()
        showToast.success(t('statePage.toast.added'))
      }

      if (mode === 'edit') {
        await updateState()
        showToast.success(t('statePage.toast.updated'))
      }

      // Notify parent so it can refresh its list
      onSuccess?.()

      // Close modal
      onClose?.()
    } catch (err) {
      console.error('State save failed:', err)

      // Handle duplicate / server validation errors
      const serverMsg = err?.response?.data?.message
      if (serverMsg) {
        showToast.error(serverMsg)
      } else {
        showToast.error(t('statePage.toast.error'))
      }
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= RENDER ================= */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`statePage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('statePage.form.state')}
        value={formData.State}
        readOnly={isReadOnly}
        required
        error={errors.State}
        onChange={(e) => handleChange('State', e.target.value)}
      />
    </Modal>
  )
}

export default StateFormModal