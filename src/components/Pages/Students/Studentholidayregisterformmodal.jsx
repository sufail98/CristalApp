import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../Common/Modal'
import TextInput from '../../Common/LayOut/Textinput'
import axiosInstance from '../../../utils/axiosConfig'
import { showToast } from '../../../utils/toast'

const INITIAL_FORM = {
  holidayName: '',
  date: '',
  narration: '',
}

const StudentHolidayRegisterFormModal = ({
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

  /* ========== Sync form when modal opens / editData changes ========== */

  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({
        holidayName: editData.holidayName || '',
        date: editData.date || '',
        narration: editData.narration || '',
      })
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

    if (!formData.holidayName.trim()) {
      newErrors.holidayName = t('common.validation.required', {
        field: t('studentHolidayRegisterPage.form.holidayName'),
      })
    }

    if (!formData.date.trim()) {
      newErrors.date = t('common.validation.required', {
        field: t('studentHolidayRegisterPage.form.date'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createHoliday = async () => {
    return axiosInstance.post('/save-studentholidayregister', {
      holidayName: formData.holidayName.trim(),
      date: formData.date.trim(),
      narration: formData.narration.trim(),
      branchId: Number(branchId),
      CreatedUser: userId,
    })
  }

  const updateHoliday = async () => {
    const id = editData?.holidayId
    return axiosInstance.post(`/update-studentholidayregister/${id}`, {
      holidayName: formData.holidayName.trim(),
      date: formData.date.trim(),
      narration: formData.narration.trim(),
      branchId: Number(branchId),
      ModifiedUser: userId,
    })
  }

  /* ========== Save ========== */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createHoliday()
        showToast.success(t('studentHolidayRegisterPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateHoliday()
        showToast.success(t('studentHolidayRegisterPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save student holiday register failed:', err)
      const serverMsg =
        err?.response?.data?.message ||
        t('studentHolidayRegisterPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`studentHolidayRegisterPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      {/* Holiday Name */}
      <TextInput
        label={t('studentHolidayRegisterPage.form.holidayName')}
        value={formData.holidayName}
        readOnly={isReadOnly}
        required
        error={errors.holidayName}
        onChange={(e) => handleChange('holidayName', e.target.value)}
      />

      {/* Date */}
      <TextInput
        label={t('studentHolidayRegisterPage.form.date')}
        type="date"
        value={formData.date}
        readOnly={isReadOnly}
        required
        error={errors.date}
        onChange={(e) => handleChange('date', e.target.value)}
      />

      {/* Narration */}
      <TextInput
        label={t('studentHolidayRegisterPage.form.narration')}
        value={formData.narration}
        readOnly={isReadOnly}
        error={errors.narration}
        onChange={(e) => handleChange('narration', e.target.value)}
      />
    </Modal>
  )
}

export default StudentHolidayRegisterFormModal