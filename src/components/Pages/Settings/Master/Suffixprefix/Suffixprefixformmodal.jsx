import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import SearchableSelect from '../../../../Common/Dropdown'

const INITIAL_FORM = {
  voucherType: '',
  prefix: '',
  suffix: '',
  startIndex: '',
  addWithZero: false,
  noOfZero: '',
}

const VOUCHER_ITEMS = [
  "Advance Payment", "Bank Reconciliation", "Contra Voucher", "Damage Stock",
  "Delivery Note", "Interest Payable", "Interest Receivable", "Journal Voucher",
  "Manufacturing Journal", "Material Receipt", "Payment Voucher", "PDC clearance",
  "PDC Payable", "PDC Receivable", "Physical Stock", "Purchase Invoice",
  "Purchase Order", "Purchase Return", "Proforma Invoice", "Receipt Voucher",
  "Rejection In", "Rejection Out", "Sales Invoice-No Tax", "Sales Invoice",
  "Sales Quotation", "Sales Order", "Sales Return", "Stock Transfer",
  "Vat Journal", "Service Voucher", "Used Stock", "Employee",
  "Additional Cost-Purchase Invoice", "Additional Cost-Purchase Return",
  "Additional Cost-Sales Invoice", "Additional Cost-Sales Return",
  "Purchase Cart", "Purchase Quotation", "Fee Collection"
]

const SuffixPrefixFormModal = ({
  isOpen,
  mode = 'add',
  editData = null,
  branchId = 1,
  accYear,
  accYearLabel, 
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  // ✅ Get the AccYear label to display in the form
  // const accYearLabel = useSelector(
  //   (state) => state.accYear?.accYears?.[0]?.AccYear
  // )

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const isReadOnly = mode === 'view'

  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({
        voucherType: editData.voucherType || '',
        prefix:      editData.prefix      || '',
        suffix:      editData.suffix      || '',
        startIndex:  editData.startIndex  ?? '',
        addWithZero: editData.addWithZero ?? false,
        noOfZero:    editData.noOfZero    ?? '',
      })
    } else {
      setFormData(INITIAL_FORM)
    }

    setErrors({})
  }, [isOpen, mode, editData])

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [key]: value }
      if (key === 'addWithZero' && !value) {
        updated.noOfZero = ''
      }
      return updated
    })
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.voucherType.trim()) {
      newErrors.voucherType = t('common.validation.required', {
        field: t('suffixPrefixPage.form.voucherType'),
      })
    }

    if (formData.startIndex === '' || isNaN(Number(formData.startIndex))) {
      newErrors.startIndex = t('common.validation.required', {
        field: t('suffixPrefixPage.form.startIndex'),
      })
    }

    if (formData.addWithZero) {
      if (formData.noOfZero === '' || isNaN(Number(formData.noOfZero))) {
        newErrors.noOfZero = t('common.validation.required', {
          field: t('suffixPrefixPage.form.noOfZero'),
        })
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

 const createSuffixPrefix = async () => {
  return axiosInstance.post('/save-suffix-prefix', {
    voucherType: formData.voucherType.trim(),
    yearId:      Number(accYear),  // ✅ convert string "1" to number 1
    suffix:      formData.suffix.trim(),
    prefix:      formData.prefix.trim(),
    startIndex:  Number(formData.startIndex),
    addWithZero: formData.addWithZero,
    noOfZero:    formData.addWithZero ? Number(formData.noOfZero) : 0,
    branchId,
    CreatedUser: userId,
  })
}

const updateSuffixPrefix = async () => {
  const id = editData?.suffixPrefixId || editData?.id
  return axiosInstance.post(`/update-suffix-prefix/${id}`, {
    voucherType: formData.voucherType.trim(),
    yearId:      Number(accYear),  // ✅ convert string "1" to number 1
    suffix:      formData.suffix.trim(),
    prefix:      formData.prefix.trim(),
    startIndex:  Number(formData.startIndex),
    addWithZero: formData.addWithZero,
    noOfZero:    formData.addWithZero ? Number(formData.noOfZero) : 0,
    branchId,
    ModifiedUser: userId,
  })
}

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createSuffixPrefix()
        showToast.success(t('suffixPrefixPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateSuffixPrefix()
        showToast.success(t('suffixPrefixPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save suffix-prefix failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('suffixPrefixPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      title={t(`suffixPrefixPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      {/* ✅ Year ID — always read-only, shows the current academic year */}
      <TextInput
        label={t('suffixPrefixPage.form.yearId')}
        value={accYearLabel || accYear || ''}
        readOnly
      />

      <div className="flex flex-col gap-1">
  <label className="text-sm font-medium text-gray-700">
    {t('suffixPrefixPage.form.voucherType')}
    <span className="text-red-500 ml-1">*</span>
  </label>
  <SearchableSelect
    value={formData.voucherType}
    placeholder="Select Voucher Type"
    options={VOUCHER_ITEMS.map((item) => ({ label: item, value: item }))}
    onChange={(val) => handleChange('voucherType', val)}
    disabled={isReadOnly}
  />
  {errors.voucherType && (
    <p className="text-xs text-red-500">{errors.voucherType}</p>
  )}
</div>

      <TextInput
        label={t('suffixPrefixPage.form.prefix')}
        value={formData.prefix}
        readOnly={isReadOnly}
        error={errors.prefix}
        onChange={(e) => handleChange('prefix', e.target.value)}
      />

      <TextInput
        label={t('suffixPrefixPage.form.suffix')}
        value={formData.suffix}
        readOnly={isReadOnly}
        error={errors.suffix}
        onChange={(e) => handleChange('suffix', e.target.value)}
      />

      <TextInput
        label={t('suffixPrefixPage.form.startIndex')}
        value={formData.startIndex}
        readOnly={isReadOnly}
        required
        type="number"
        min="0"
        error={errors.startIndex}
        onChange={(e) => handleChange('startIndex', e.target.value)}
      />

      <div className="flex items-center gap-2 mt-1">
        <input
          id="addWithZero"
          type="checkbox"
          checked={formData.addWithZero}
          disabled={isReadOnly}
          onChange={(e) => handleChange('addWithZero', e.target.checked)}
          className="w-4 h-4 accent-blue-600 cursor-pointer"
        />
        <label
          htmlFor="addWithZero"
          className="text-sm font-medium text-gray-700 select-none cursor-pointer"
        >
          {t('suffixPrefixPage.form.addWithZero')}
        </label>
      </div>

      {formData.addWithZero && (
        <TextInput
          label={t('suffixPrefixPage.form.noOfZero')}
          value={formData.noOfZero}
          readOnly={isReadOnly}
          required
          type="number"
          min="0"
          error={errors.noOfZero}
          onChange={(e) => handleChange('noOfZero', e.target.value)}
        />
      )}
    </Modal>
  )
}

export default SuffixPrefixFormModal