import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = {
  currencySymbol: '',
  currencyName: '',
  subunitName: '',
  noOfDecimalPlace: '',
  narration: '',
}

const CurrencyFormModal = ({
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
      setFormData({
        currencySymbol: editData.currencySymbol || '',
        currencyName: editData.currencyName || '',
        subunitName: editData.subunitName || '',
        noOfDecimalPlace: editData.noOfDecimalPlace ?? '',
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

    if (!formData.currencySymbol.trim()) {
      newErrors.currencySymbol = t('common.validation.required', {
        field: t('currencyPage.form.symbol'),
      })
    }

    if (!formData.currencyName.trim()) {
      newErrors.currencyName = t('common.validation.required', {
        field: t('currencyPage.form.name'),
      })
    }

    if (!formData.subunitName.trim()) {
      newErrors.subunitName = t('common.validation.required', {
        field: t('currencyPage.form.subunit'),
      })
    }

    if (
      formData.noOfDecimalPlace === '' ||
      isNaN(Number(formData.noOfDecimalPlace))
    ) {
      newErrors.noOfDecimalPlace = t('common.validation.required', {
        field: t('currencyPage.form.decimals'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createCurrency = async () => {
    return axiosInstance.post('/save-currency', {
      currencySymbol: formData.currencySymbol.trim(),
      currencyName: formData.currencyName.trim(),
      subunitName: formData.subunitName.trim(),
      noOfDecimalPlace: formData.noOfDecimalPlace,
      narration: formData.narration.trim(),
      branchId,
      CreatedUser: userId,
    })
  }

  const updateCurrency = async () => {
    const id = editData?.currencyId || editData?.id
    return axiosInstance.post(`/update-currency/${id}`, {
      currencySymbol: formData.currencySymbol.trim(),
      currencyName: formData.currencyName.trim(),
      subunitName: formData.subunitName.trim(),
      noOfDecimalPlace: formData.noOfDecimalPlace,
      narration: formData.narration.trim(),
      branchId,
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
        await createCurrency()
        showToast.success(t('currencyPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateCurrency()
        showToast.success(t('currencyPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save currency failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('currencyPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`currencyPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('currencyPage.form.symbol')}
        value={formData.currencySymbol}
        readOnly={isReadOnly}
        required
        error={errors.currencySymbol}
        onChange={(e) => handleChange('currencySymbol', e.target.value)}
      />

      <TextInput
        label={t('currencyPage.form.name')}
        value={formData.currencyName}
        readOnly={isReadOnly}
        required
        error={errors.currencyName}
        onChange={(e) => handleChange('currencyName', e.target.value)}
      />

      <TextInput
        label={t('currencyPage.form.subunit')}
        value={formData.subunitName}
        readOnly={isReadOnly}
        required
        error={errors.subunitName}
        onChange={(e) => handleChange('subunitName', e.target.value)}
      />

      <TextInput
        label={t('currencyPage.form.decimals')}
        value={formData.noOfDecimalPlace}
        readOnly={isReadOnly}
        required
        type="number"
        min="0"
        error={errors.noOfDecimalPlace}
        onChange={(e) => handleChange('noOfDecimalPlace', e.target.value)}
      />

      <TextInput
        label={t('currencyPage.form.narration')}
        value={formData.narration}
        readOnly={isReadOnly}
        error={errors.narration}
        onChange={(e) => handleChange('narration', e.target.value)}
      />
    </Modal>
  )
}

export default CurrencyFormModal