import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import SearchableSelect from '../../../Common/Dropdown'
import Modal from '../../../Common/Modal'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig' 

const FeeMonthForm = ({
  isOpen,
  mode = 'add',
  initialData = null,
  isSaving = false,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation()

  const [formData, setFormData] = useState({
    FeeMonth: '',
    OrderNo: '',
    BusMonth: '',
    Status: true,
  })
  const [errors, setErrors] = useState({})
  const [isFetchingOrderNo, setIsFetchingOrderNo] = useState(false)

  const isReadOnly = mode === 'view'

  const fetchOrderNo = async () => {
  setIsFetchingOrderNo(true)
  try {
    const res = await axiosInstance.get('/feemonth-order-number')

    // axiosInstance interceptor already unwraps response.data, so res IS the data
    const data = res?.data ?? res   // handles both intercepted and non-intercepted shapes

    console.log('Order No API response:', data)

    const orderNo =
      data?.OrderNo ??
      data?.order_no ??
      data?.order_number ??
      data?.next_order ??
      data?.nextOrderNo ??
      null

    if (orderNo !== null) {
      setFormData((prev) => ({ ...prev, OrderNo: orderNo }))
      setErrors((prev) => ({ ...prev, OrderNo: '' }))
    } else {
      console.error('Could not find OrderNo in response:', data)
    }
  } catch (error) {
    console.error('Failed to fetch order number:', error)
    setErrors((prev) => ({ ...prev, OrderNo: 'Failed to fetch order number' }))
  } finally {
    setIsFetchingOrderNo(false)
  }
}

  /* Sync form when modal opens */
  useEffect(() => {
    if (isOpen) {
      setFormData({
        FeeMonth: initialData?.FeeMonth ?? '',
        OrderNo: initialData?.OrderNo ?? '',
        BusMonth: initialData?.BusMonth ?? 'GENERAL',
        Status: initialData?.Status ?? true,
      })
      setErrors({})

      if (mode === 'add') {
        fetchOrderNo()
      }
    }
  }, [isOpen, initialData, mode])

  /* ── Handlers ─────────────────────────────────────────────── */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    const newValue = type === 'checkbox' ? checked : value
    setFormData((prev) => ({ ...prev, [name]: newValue }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const validate = () => {
    const newErrors = {}

    if (!formData.FeeMonth?.trim()) {
      newErrors.FeeMonth = t('common.validation.required', {
        field: t('feeMonthPage.form.feeMonth'),
      })
    }

    // Skip OrderNo validation if still fetching
    if (!isFetchingOrderNo && (!formData.OrderNo || formData.OrderNo <= 0)) {
      newErrors.OrderNo = t('common.validation.required', {
        field: t('feeMonthPage.form.orderNo'),
      })
    }

    if (!formData.BusMonth?.trim()) {
      newErrors.BusMonth = t('common.validation.required', {
        field: t('feeMonthPage.form.busMonth'),
      })
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return false
    }

    return true
  }

  const handleSave = () => {
    if (isSaving || isFetchingOrderNo || !validate()) return
    onSave?.(
      {
        FeeMonth: formData.FeeMonth.trim(),
        OrderNo: parseInt(formData.OrderNo, 10),
        BusMonth: formData.BusMonth.trim(),
        Status: formData.Status,
      },
      mode
    )
  }

  /* ── Render ───────────────────────────────────────────────── */
  return (
    <Modal
      isOpen={isOpen}
      title={t(`feeMonthPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <div className="space-y-4">

        {/* Order No — always read-only, auto-filled from API */}
        <div>
          <TextInput
            label={t('feeMonthPage.form.orderNo')}
            name="OrderNo"
            type="number"
            value={formData.OrderNo}
            readOnly={true}
            required
            error={errors.OrderNo}
            onChange={handleChange}
            placeholder={isFetchingOrderNo ? 'Fetching...' : 'Auto-generated'}
          />
          {isFetchingOrderNo && (
            <p className="text-xs text-gray-400 mt-1">Fetching order number...</p>
          )}
        </div>

        <TextInput
          label={t('feeMonthPage.form.feeMonth')}
          name="FeeMonth"
          value={formData.FeeMonth}
          readOnly={isReadOnly}
          required
          error={errors.FeeMonth}
          onChange={handleChange}
          placeholder={t('feeMonthPage.form.feeMonthPlaceholder') || 'e.g., April'}
        />

        <SearchableSelect
          label={t('feeMonthPage.form.busMonth')}
          value={formData.BusMonth}
          onChange={(val) => {
            setFormData((prev) => ({ ...prev, BusMonth: val }))
            if (errors.BusMonth) {
              setErrors((prev) => ({ ...prev, BusMonth: '' }))
            }
          }}
          disabled={isReadOnly}
          required
          error={errors.BusMonth}
          placeholder="Select Bus Month Type"
          options={[
            { label: 'General', value: 'General' },
            { label: 'Bus Month', value: 'Bus Month' },
            { label: 'Hostel Month', value: 'Hostel Month' },
            { label: 'Individual Month', value: 'Individual Month' },
          ]}
        />
      </div>
    </Modal>
  )
}

export default FeeMonthForm