import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = {
  currencyId: '',
  date: '',
  rate: '',
  narration: '',
}

const CurrencyConversionFormModal = ({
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
  const [currencies, setCurrencies] = useState([])
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const isReadOnly = mode === 'view'

  /* ========== Fetch currencies for dropdown ========== */

  useEffect(() => {
    if (!isOpen) return
    const fetchCurrencies = async () => {
      try {
        const res = await axiosInstance.get('/currencies')
        setCurrencies(res.data?.data || res.data || [])
      } catch (err) {
        console.error('Fetch currencies failed:', err)
      }
    }
    fetchCurrencies()
  }, [isOpen])

  /* ========== Sync form when modal opens / editData changes ========== */

  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({
        currencyId: editData.currencyId ?? '',
        date: editData.date ? editData.date.toString().split(' ')[0].split('T')[0] : '',
        rate: editData.rate ?? '',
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

    if (!formData.currencyId) {
      newErrors.currencyId = t('common.validation.required', {
        field: t('currencyConversionPage.form.currency'),
      })
    }

    if (!formData.date) {
      newErrors.date = t('common.validation.required', {
        field: t('currencyConversionPage.form.date'),
      })
    }

    if (formData.rate === '' || isNaN(Number(formData.rate))) {
      newErrors.rate = t('common.validation.required', {
        field: t('currencyConversionPage.form.rate'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createConversion = async () => {
    return axiosInstance.post('/save-currency-conversion', {
      currencyId: Number(formData.currencyId),
      date: formData.date,
      rate: Number(formData.rate),
      narration: formData.narration.trim(),
      branchId,
      CreatedUser: String(userId),
    })
  }

  const updateConversion = async () => {
    const id = editData?.currencyConversionId || editData?.id
    return axiosInstance.post(`/update-currency-conversion/${id}`, {
      currencyId: Number(formData.currencyId),
      date: formData.date,
      rate: Number(formData.rate),
      narration: formData.narration.trim(),
      branchId,
      ModifiedUser: String(userId),
    })
  }

  /* ========== Save ========== */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createConversion()
        showToast.success(t('currencyConversionPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateConversion()
        showToast.success(t('currencyConversionPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save currency conversion failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('currencyConversionPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`currencyConversionPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      {/* Currency Dropdown */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">
          {t('currencyConversionPage.form.currency')}
          <span className="text-red-500 ml-1">*</span>
        </label>
        <select
          value={formData.currencyId}
          disabled={isReadOnly}
          onChange={(e) => handleChange('currencyId', e.target.value)}
          className={`border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 ${
            errors.currencyId ? 'border-red-500' : 'border-gray-300'
          } ${isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
        >
          <option value="">
            {t('currencyConversionPage.form.selectCurrency')}
          </option>
          {currencies.map((c) => (
            <option
              key={c.currencyId || c.id}
              value={c.currencyId || c.id}
            >
              {c.currencyName} ({c.currencySymbol})
            </option>
          ))}
        </select>
        {errors.currencyId && (
          <span className="text-xs text-red-500">{errors.currencyId}</span>
        )}
      </div>

      <TextInput
        label={t('currencyConversionPage.form.date')}
        value={formData.date}
        readOnly={isReadOnly}
        required
        type="date"
        error={errors.date}
        onChange={(e) => handleChange('date', e.target.value)}
      />

      <TextInput
        label={t('currencyConversionPage.form.rate')}
        value={formData.rate}
        readOnly={isReadOnly}
        required
        type="number"
        min="0"
        step="any"
        error={errors.rate}
        onChange={(e) => handleChange('rate', e.target.value)}
      />

      <TextInput
        label={t('currencyConversionPage.form.narration')}
        value={formData.narration}
        readOnly={isReadOnly}
        error={errors.narration}
        onChange={(e) => handleChange('narration', e.target.value)}
      />
    </Modal>
  )
}

export default CurrencyConversionFormModal