import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const NationalityFormModal = ({
  isOpen,
  mode = 'add',       // 'add' | 'edit' | 'view'
  initialData = null,  // row data for edit/view (must contain NationalityId)
  onClose,
  onSuccess,           // callback after successful save/update → parent refreshes list
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const isReadOnly = mode === 'view'

  /* ================= INTERNAL STATE ================= */

  const [formData, setFormData] = useState({ Nationality: '' })
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  /* ================= RESET FORM WHEN MODAL OPENS ================= */

  useEffect(() => {
    if (!isOpen) return

    if ((mode === 'edit' || mode === 'view') && initialData) {
      setFormData({ Nationality: initialData.Nationality || '' })
    } else {
      setFormData({ Nationality: '' })
    }

    setErrors({})
    setIsSaving(false)
  }, [isOpen, mode, initialData])

  /* ================= HANDLERS ================= */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  /* ================= VALIDATION ================= */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.Nationality.trim()) {
      newErrors.Nationality = t('common.validation.required', {
        field: t('common.table.nationality'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ================= API CALLS ================= */

  const createNationality = async () => {
    await axiosInstance.post('/save-nationality', {
      Nationality: formData.Nationality.trim(),
      branchId: BRANCH_ID,
      CreatedUser: Number(userId),
      
    })
  }

  const updateNationality = async () => {
    const nationalityId = initialData?.NationalityId || initialData?.id

    await axiosInstance.post(`/update-nationality/${nationalityId}`, {
      Nationality: formData.Nationality.trim(),
      branchId: BRANCH_ID,
      ModifiedUser: Number(userId),
    })
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || isReadOnly) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createNationality()
        showToast.success(t('nationalityPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateNationality()
        showToast.success(t('nationalityPage.toast.updated'))
      }

      // Notify parent to refresh its list
      onSuccess?.()

      // Close modal
      onClose?.()
    } catch (err) {
      console.error('Nationality save failed:', err)

      const serverMsg = err?.response?.data?.message
      if (serverMsg) {
        showToast.error(serverMsg)
      } else {
        showToast.error(t('nationalityPage.toast.error'))
      }
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= RENDER ================= */

  return (
    <Modal
      isOpen={isOpen}
      title={
        mode === 'add'
          ? t('common.actions.new')
          : mode === 'edit'
            ? t('common.actions.edit')
            : t('common.actions.view')
      }
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('common.table.nationality')}
        value={formData.Nationality}
        readOnly={isReadOnly}
        required
        error={errors.Nationality}
        onChange={(e) => handleChange('Nationality', e.target.value)}
      />
    </Modal>
  )
}

export default NationalityFormModal