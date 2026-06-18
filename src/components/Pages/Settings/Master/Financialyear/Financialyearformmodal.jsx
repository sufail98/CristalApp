import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const toInputDate = (val) => {
  if (!val) return ''
  const s = val.toString().split('T')[0].split(' ')[0]
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
    const [d, m, y] = s.split('-')
    return `${y}-${m}-${d}`
  }
  return s
}

const INITIAL_FORM = {
  fromDate: '',
  toDate: '',
  closed: false,
}

const FinancialYearFormModal = ({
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
        fromDate: toInputDate(editData.fromDate),
        toDate: toInputDate(editData.toDate),
        closed: editData.closed ?? false,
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

    if (!formData.fromDate) {
      newErrors.fromDate = t('common.validation.required', {
        field: t('financialYearPage.form.fromDate'),
      })
    }

    if (!formData.toDate) {
      newErrors.toDate = t('common.validation.required', {
        field: t('financialYearPage.form.toDate'),
      })
    }

    if (
      formData.fromDate &&
      formData.toDate &&
      formData.toDate <= formData.fromDate
    ) {
      newErrors.toDate = t('financialYearPage.validation.toDateAfterFromDate')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createFinancialYear = async () => {
    return axiosInstance.post('/save-financial-year', {
      fromDate: formData.fromDate,
      toDate: formData.toDate,
      closed: formData.closed,
      branchId,
      CreatedUser: String(userId),
    })
  }

  const updateFinancialYear = async () => {
    console.log('🔍 editData keys:', editData)
   const id = editData?.yearId
    return axiosInstance.post(`/update-financial-year/${id}`, {
      fromDate: formData.fromDate,
      toDate: formData.toDate,
      closed: formData.closed,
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
        await createFinancialYear()
        showToast.success(t('financialYearPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateFinancialYear()
        showToast.success(t('financialYearPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save financial year failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('financialYearPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`financialYearPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      {/* From Date */}
      <TextInput
        label={t('financialYearPage.form.fromDate')}
        value={formData.fromDate}
        readOnly={isReadOnly}
        required
        type="date"
        error={errors.fromDate}
        onChange={(e) => handleChange('fromDate', e.target.value)}
      />

      {/* To Date */}
      <TextInput
        label={t('financialYearPage.form.toDate')}
        value={formData.toDate}
        readOnly={isReadOnly}
        required
        type="date"
        error={errors.toDate}
        onChange={(e) => handleChange('toDate', e.target.value)}
      />

      {/* Closed Toggle */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">
          {t('financialYearPage.form.status')}
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={isReadOnly}
            onClick={() => !isReadOnly && handleChange('closed', !formData.closed)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 ${
              formData.closed ? 'bg-red-500' : 'bg-green-500'
            } ${isReadOnly ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                formData.closed ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span
            className={`text-sm font-medium ${
              formData.closed ? 'text-red-600' : 'text-green-600'
            }`}
          >
            {formData.closed
              ? t('financialYearPage.status.closed')
              : t('financialYearPage.status.open')}
          </span>
        </div>
      </div>
    </Modal>
  )
}

export default FinancialYearFormModal