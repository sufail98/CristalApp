import React, { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { FaSave, FaTimes } from 'react-icons/fa'
import { fetchAccYears } from '../../../../redux/slice/accYearSlice'
import Dropdown from '../../../Common/LayOut/Dropdown'
import Navbar from '../../../Common/Navbar'
import axiosInstance from '../../../../utils/axiosConfig'
import TextInput from '../../../Common/LayOut/Textinput'
import { showToast } from '../../../../utils/toast'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { apps } from '../../../../utils/menuData'


const FeeSettingsForm = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const dispatch = useDispatch()

  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);
  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('feeSettings')
  const accYearsData = useSelector((state) => state.accYear?.accYears || [])
   const activeYear = accYearsData.find(i => i.status === true);
   // ── Standards from Redux ──
const { standards: reduxStandards } = useSelector((state) => state.stdDiv)
const standardList = Array.isArray(reduxStandards)
  ? reduxStandards
  : Array.isArray(reduxStandards?.Standard)
  ? reduxStandards.Standard
  : []
   
  const formRef = useRef(null)

  const feesApp = apps.find((app) => app.url === '/fees')
  const menus = feesApp?.menus || []

  const mode = id ? 'edit' : 'add'
  if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) return <NoAccess message={message.view} />

// Block add if no canAdd permission
if (mode === 'add' && !canAdd) return <NoAccess message={message.add} />

// Block edit if no canEdit permission
if (mode === 'edit' && !canEdit) return <NoAccess message={message.edit} />
  const [isSaving, setIsSaving] = useState(false)
  const [loadingData, setLoadingData] = useState(false)

  const [formData, setFormData] = useState({
    AccYear: activeYear?.AccYear || '',
    LedgerId: '',
    StandardId: '',
    FeeMonthId: '',
    Amount: '',
    StartingDate: '',
    DueDate: '',
    Refundable: false,
    NewAdmission: 'All',
    Consession: false,
    Status: true,
    taxId: '',
    taxType: 'GST',
  })

  /* Keep AccYear in sync with active year */
  useEffect(() => {
    if (activeYear?.AccYear) {
      setFormData((prev) => ({
        ...prev,
        AccYear: activeYear.AccYear,
      }))
    }
  }, [activeYear?.AccYear])

  /* Auto-load current date in add mode */
  useEffect(() => {
    if (mode === 'add') {
      const today = new Date().toISOString().split('T')[0]
      setFormData((prev) => ({
        ...prev,
        StartingDate: today,
        DueDate: today,
      }))
    }
  }, [mode])

  const [errors, setErrors] = useState({})
  const [dropdownData, setDropdownData] = useState({
    accYears: [],
    standards: [],
    feeMonths: [],
    ledgers: [],
    taxes: [],
  })

  /* Load dropdown data */
  useEffect(() => {
    dispatch(fetchAccYears(branchId))
    loadDropdownData()
  }, [dispatch])

  const loadDropdownData = async () => {
    try {
      setLoadingData(true)
    const [feeMonthsRes, ledgersRes, taxesRes] = await Promise.all([
  axiosInstance.post(`feemonths`, { branchId: branchId, userId: null, busMonth: ["General","Bus Month","Hostel Month"] }).catch(() => ({ data: {} })),
  axiosInstance.post('bank-account-ledgers', {
    group_ids: [49],
    branchId: branchId,
  }).catch(() => ({ data: {} })),
  axiosInstance.post('/tax-masters', {
    branchId: branchId,
    userId: null,
  }).catch(() => ({ data: {} })),
])

setDropdownData({
  accYears: (accYearsData || []).map((item) => ({
    label: item.AccYear || item.name,
    value: item.AccYear || item.AccYearId,
  })),
  standards: standardList.map((item) => ({
    label: item.Standard || item.StandardName || '',
    value: item.StandardId,
  })),
  feeMonths: (feeMonthsRes.data?.data || feeMonthsRes.data || []).map((item) => ({
    label: item.FeeMonth,
    value: item.id || item.FeeMonthId,
  })),
  ledgers: (ledgersRes?.data?.data || ledgersRes.data || []).map((item) => ({
    label: `${item.ledgerCode} - ${item.ledgerName}`,
    value: item.ledgerId,
  })),
   taxes: (taxesRes.data?.data || taxesRes.data || []).map((item) => ({
        label: item.taxName,
        value: item.taxId,
      })),
})

if (id) await fetchFeeSettingData()
  } catch (err) {
    console.error('Error loading dropdown data:', err)
    showToast.error(t('feeSettingsPage.toast.fetchError'))
  } finally {
    setLoadingData(false)
  }
}

  /* Update dropdown data when Redux accYears data changes */
  useEffect(() => {
  if (accYearsData.length > 0) {
    setDropdownData((prev) => ({
      ...prev,
      accYears: (accYearsData || []).map((item) => ({
        label: item.AccYear || item.name,
        value: item.id || item.AccYearId,
      })),
    }))
  }
}, [accYearsData])

// ── Sync standards from Redux into dropdownData ──
useEffect(() => {
  if (standardList.length > 0) {
    setDropdownData((prev) => ({
      ...prev,
      standards: standardList.map((item) => ({
        label: item.Standard || item.StandardName || '',
        value: item.StandardId,
      })),
    }))
  }
}, [standardList.length])

  /* Handle tax dropdown - hardcoded options since no API available */
//   useEffect(() => {
//   const fetchTaxes = async () => {
//     try {
//       const res = await axiosInstance.post('/tax-masters', {
//           branchId: branchId,
//           userId: null,
//         })
//       const data = res.data?.data || res.data || []
//       // console.log('Fetched taxes:', data)
//       setDropdownData((prev) => ({
//         ...prev,
//         taxes: data.map((item) => ({
//           label: item.taxName,
//           value: item.taxId,
//         })),
//       }))
//     } catch (err) {
//       console.error('Fetch taxes failed:', err)
//     }
//   }
//   fetchTaxes()
// }, [])

  const fetchFeeSettingData = async () => {
    try {
      const res = await axiosInstance.get(`get-byid-feesetting/${id}`)
      const data = res.data?.data || res.data
      console.log(data);
      
      setFormData({
        AccYear: data.AccYear ?? '',
        LedgerId: Number(data.LedgerId) ?? '',
        StandardId: data.StandardId ? Number(data.StandardId) : '',
        FeeMonthId: data.FeeMonthId ?? '',
        Amount: data.Amount ?? '',
        StartingDate: data.StartingDate ?? '',
        DueDate: data.DueDate ?? '',
        Refundable: data.Refundable ?? false,
        NewAdmission: data.NewAdmission ?? '',
        Consession: data.Consession ?? false,
        Status: data.Status ?? true,
        taxId: data.taxId ? Number(data.taxId) : '',
        taxType: data.taxType ?? 'GST',
      })
    } catch (err) {
      console.error('Fetch fee setting failed:', err)
    }
  }

  /* ── Handlers ──────────────────────────────────────────────── */

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    const newValue = type === 'checkbox' ? checked : value
    setFormData((prev) => ({ ...prev, [name]: newValue }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleDropdownChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const validate = () => {
    const newErrors = {}

    if (!formData.AccYear) {
      newErrors.AccYear = t('common.validation.required', {
        field: t('feeSettingsPage.form.accYear'),
      })
    }

    if (!formData.LedgerId) {
      newErrors.LedgerId = t('common.validation.required', {
        field: t('feeSettingsPage.form.ledgerId'),
      })
    }

    if (!formData.StandardId) {
      newErrors.StandardId = t('common.validation.required', {
        field: t('feeSettingsPage.form.standardId'),
      })
    }

    if (!formData.FeeMonthId) {
      newErrors.FeeMonthId = t('common.validation.required', {
        field: t('feeSettingsPage.form.feeMonthId'),
      })
    }

    if (!formData.Amount || formData.Amount <= 0) {
      newErrors.Amount = t('common.validation.required', {
        field: t('feeSettingsPage.form.amount'),
      })
    }

    if (!formData.StartingDate) {
      newErrors.StartingDate = t('common.validation.required', {
        field: t('feeSettingsPage.form.startingDate'),
      })
    }

    if (!formData.DueDate) {
      newErrors.DueDate = t('common.validation.required', {
        field: t('feeSettingsPage.form.dueDate'),
      })
    }

    if (formData.NewAdmission === '' || formData.NewAdmission === undefined) {
      newErrors.NewAdmission = t('common.validation.required', {
        field: t('feeSettingsPage.form.newAdmission'),
      })
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return false
    }

    return true
  }

  const handleCancel = () => {
    navigate('/fees/master/fee-settings')
  }

  const clearForm = () => {
    const today = new Date().toISOString().split('T')[0]
    setFormData({
      AccYear: activeYear?.AccYear || '',
      LedgerId: '',
      StandardId: '',
      FeeMonthId: '',
      Amount: '',
      StartingDate: today,
      DueDate: today,
      Refundable: false,
      NewAdmission: 'All',
      Consession: false,
      Status: true,
      taxId: '',
      taxType: 'GST',
    })
    setErrors({})
  }

  const handleSaveClick = async () => {
    if (isSaving || !validate()) return

    try {
      setIsSaving(true)
      const payload = {
        AccYear: formData.AccYear,
        LedgerId: formData.LedgerId,
        StandardId: formData.StandardId,
        FeeMonthId: formData.FeeMonthId,
        Amount: parseFloat(formData.Amount),
        StartingDate: formData.StartingDate,
        DueDate: formData.DueDate,
        Refundable: formData.Refundable,
        NewAdmission: formData.NewAdmission,
        Consession: formData.Consession,
        Status: formData.Status,
        taxId: formData.taxId,
        taxType: formData.taxType,
        branchId: branchId,
        [mode === 'add' ? 'CreatedUser' : 'ModifiedUser']: String(userId || 'admin'),
      }

      if (mode === 'add') {
        await axiosInstance.post('save-feesetting', payload)
        showToast.success(t('feeSettingsPage.toast.added'))
        clearForm()
      } else {
        await axiosInstance.post(`update-feesetting/${id}`, payload)
        showToast.success(t('feeSettingsPage.toast.updated'))
      }

      // navigate('/fees/master/fee-settings')
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('feeSettingsPage.toast.error'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await handleSaveClick()
  }

  const refundableOptions = [
    { label: t('common.yes') || 'Yes', value: true },
    { label: t('common.no') || 'No', value: false },
  ]

  const newAdmissionOptions = [
    { label: 'All', value: 'All' },
    { label: 'New Admission', value: 'New Admission' },
    { label: 'Old Admission', value: 'Old Admission' },
  ]

  const statusOptions = [
    { label: t('common.status.active'), value: true },
    { label: t('common.status.inactive'), value: false },
  ]

  const taxTypeOptions = [
    { label: 'Included', value: 'Included' },
    { label: 'Excluded', value: 'Excluded' },
  ]

  return (
    <div className='overflow-auto min-h-screen'>
      <Navbar
        menus={menus}
        pageTitle={t('apps.fees')}
        subTitle={mode === 'add' ? t('feeSettingsPage.modal.add') : t('feeSettingsPage.modal.edit')}
        actionButtons={[
          {
            label: t('common.actions.cancel'),
            onClick: handleCancel,
            icon: <FaTimes size={14} />,
            variant: 'outline',
            disabled: isSaving, 
          },
          {
  label: isSaving ? t('common.saving') : mode === 'edit' ? 'Update' : t('common.actions.save'),
  onClick: handleSaveClick,
  icon: <FaSave size={14} />,
  disabled: isSaving || (mode === 'add' ? !canAdd : !canEdit),
},
        ]}
      />

      <div className="p-4">
        <form ref={formRef} onSubmit={handleSubmit} className="">
         <div className="flex flex-col gap-4 max-w-3xl mx-auto">

 <div className="grid grid-cols-[150px_1fr] items-center gap-0">
<label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.accYear')} <span className="text-red-500">*</span></label>
  <div className="w-1/2">
    <Dropdown options={dropdownData.accYears} value={formData.AccYear} disabled={true} error={errors.AccYear} onChange={(value) => handleDropdownChange('AccYear', value)} searchable emptyMessage={t('common.noData')} placeholder="Select Acc Year" />
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.standardId')} <span className="text-red-500">*</span></label>
    <Dropdown options={dropdownData.standards} value={formData.StandardId} error={errors.StandardId} onChange={(value) => handleDropdownChange('StandardId', value)} searchable emptyMessage={t('common.noData')} placeholder="Select Standard" />
  </div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.feeMonthId')} <span className="text-red-500">*</span></label>
    <Dropdown options={dropdownData.feeMonths} value={formData.FeeMonthId} error={errors.FeeMonthId} onChange={(value) => handleDropdownChange('FeeMonthId', value)} searchable emptyMessage={t('common.noData')} placeholder="Select Fee Month" />
  </div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.ledgerId')} <span className="text-red-500">*</span></label>
    <Dropdown options={dropdownData.ledgers} value={formData.LedgerId} error={errors.LedgerId} onChange={(value) => handleDropdownChange('LedgerId', value)} searchable emptyMessage={t('common.noData')} placeholder="Select Fee Head" />
  </div>

<style>{`
  input.amount-input {
    font-size: 25px !important;
    font-weight: bold !important;
    color: #ef4444 !important;
    height: 48px !important;
    line-height: 48px !important;
    padding-left: 12px !important;
  }
`}</style>

<div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '15px' }}>
    {t('feeSettingsPage.form.amount')} <span className="text-red-500">*</span>
  </label>
  <div className="w-full">
    <input
      name="Amount"
      type="number"
      value={formData.Amount}
      onChange={handleChange}
      placeholder="0.00"
      step="0.01"
      className="amount-input w-full border border-gray-300 rounded-md outline-none focus:border-blue-500"
    />
    {errors.Amount && (
      <p className="text-red-500 text-xs mt-1">{errors.Amount}</p>
    )}
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.startingDate')} <span className="text-red-500">*</span></label>
  <div className="w-1/2">
    <TextInput name="StartingDate" type="date" value={formData.StartingDate ? formData.StartingDate.split('T')[0] : ''} error={errors.StartingDate} onChange={(e) => setFormData((prev) => ({ ...prev, StartingDate: e.target.value }))} />
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.dueDate')} <span className="text-red-500">*</span></label>
  <div className="w-1/2">
    <TextInput name="DueDate" type="date" value={formData.DueDate ? formData.DueDate.split('T')[0] : ''} error={errors.DueDate} onChange={(e) => setFormData((prev) => ({ ...prev, DueDate: e.target.value }))} />
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.FeeType')} <span className="text-red-500">*</span></label>
  <div className="w-1/2">
    <Dropdown options={newAdmissionOptions} value={formData.NewAdmission} error={errors.NewAdmission} onChange={(value) => handleDropdownChange('NewAdmission', value)} emptyMessage={t('common.noData')} />
  </div>
</div>

 <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.taxType')}</label>
  <div className="w-1/2">
    <Dropdown options={taxTypeOptions} value={formData.taxType} onChange={(value) => handleDropdownChange('taxType', value)} emptyMessage={t('common.noData')} placeholder="Select Fee Type" />
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>{t('feeSettingsPage.form.taxId')}</label>
  <div className="w-1/2">
    <Dropdown options={dropdownData.taxes} value={formData.taxId} onChange={(value) => handleDropdownChange('taxId', value)} searchable emptyMessage={t('common.noData')} placeholder="Select Tax" />
  </div>
</div>

</div>

          <div className="mt-8 space-y-4">
            <div className="flex items-center gap-6 max-w-3xl mx-auto">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="Refundable"
                  checked={formData.Refundable}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm font-medium text-gray-700">
                  {t('feeSettingsPage.form.refundable')}
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="Consession"
                  checked={formData.Consession}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm font-medium text-gray-700">
                  {t('feeSettingsPage.form.consession')}
                </span>
              </label>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default FeeSettingsForm
