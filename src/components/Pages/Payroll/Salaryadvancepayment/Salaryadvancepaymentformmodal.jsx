import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import Dropdown from '../../../Common/LayOut/Dropdown'
import Loading from '../../../Common/Loading'
import NoAccess from '../../../Common/NoAccess'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import EmployeeSelectionModal from './EmployeeSelectionModal'

const BRANCH_ID = 1

const defaultForm = {
  voucherNo:      '',
  suffixPrefixId: '',
  advanceNo:      '',
  date:           new Date().toISOString().split('T')[0],
  employeeId:     '',
  ledgerId:       '',
  amount:         '',
  month:          '',
  narration:      '',
  chequeNo:       '',
  chequeDate:     '',
}

const SalaryAdvancePaymentForm = () => {
  const { advanceId } = useParams()
  const isEditMode    = Boolean(advanceId)

  const { t }    = useTranslation()
  const navigate = useNavigate()
  const { userData } = useSelector((state) => state.auth)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus      = payrollApp?.menus || []

  const {
    canAdd, canEdit, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('salaryadvancepayment')

  /* ── State ── */
  const [formData, setFormData]               = useState(defaultForm)
  const [errors, setErrors]                   = useState({})
  const [loading, setLoading]                 = useState(false)
  const [editDataLoading, setEditDataLoading] = useState(false)
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false)
  const [selectedEmployeeProfile, setSelectedEmployeeProfile] = useState(null)

  /* ── Dropdown options ── */
  const [employeeOptions, setEmployeeOptions]         = useState([])
  const [employeeLoading, setEmployeeLoading]         = useState(false)
  const [ledgerOptions, setLedgerOptions]             = useState([])
  const [ledgerLoading, setLedgerLoading]             = useState(false)
  const [suffixPrefixOptions, setSuffixPrefixOptions] = useState([])
  const [suffixPrefixLoading, setSuffixPrefixLoading] = useState(false)
  const [yearId, setYearId]                           = useState(null)

  /* ── Helpers ── */
  const formatDate = (d) => (d ? d.split('T')[0].split(' ')[0] : '')
  const toISO      = (d) => (d ? `${d}T00:00:00` : null)

  /* ── Fetch dropdowns ── */
  const fetchEmployees = useCallback(async () => {
    setEmployeeLoading(true)
    try {
      const res  = await axiosInstance.post('/employees', { branchId: BRANCH_ID })
      const data = res.data?.data || res.data || []
      setEmployeeOptions(data.map((e) => ({ label: e.employeeName || e.name, value: e.employeeId || e.id })))
    } catch (err) { console.error(err) }
    finally { setEmployeeLoading(false) }
  }, [])

  const fetchLedgers = useCallback(async () => {
    setLedgerLoading(true)
    try {
      const res  = await axiosInstance.post('/account-ledgers', { group_ids: [5, 6], branchId: BRANCH_ID })
      const data = res.data?.data || res.data || []
      setLedgerOptions(data.map((l) => ({ label: l.ledgerName || l.name, value: l.ledgerId || l.id })))
    } catch (err) { console.error(err) }
    finally { setLedgerLoading(false) }
  }, [])

  const fetchActiveYear = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/financial-years', { params: { userId: null } })
      const years = res.data?.data || res.data || []
      const activeYear = years.find(
        (y) => y.closed === false || y.closed === 0 || y.closed === 'false'
      ) || years[0]
      if (activeYear) setYearId(activeYear.yearId)
    } catch (err) { console.error('Fetch financial years failed:', err) }
  }, [])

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

 const fetchSuffixPrefix = useCallback(async () => {
  if (!yearId) {
    console.log('fetchSuffixPrefix: yearId is null, skipping')
    return
  }
  console.log('fetchSuffixPrefix: yearId =', yearId)
  setSuffixPrefixLoading(true)
  try {
    const results = await Promise.all(
      VOUCHER_ITEMS.map((vt) =>
        axiosInstance
          .get('/suffix-prefix-by-voucherType-yearId', {
            params: { voucherType: vt, yearId, branchId: BRANCH_ID },
          })
          .then((r) => {
            const raw = r.data?.data || r.data || []
            const arr = Array.isArray(raw) ? raw : [raw].filter(Boolean)
            if (arr.length) console.log(`✅ ${vt}:`, arr)  // ← add this
            return arr
          })
          .catch((err) => {
            console.log(`❌ ${vt}: failed`, err?.response?.status)
            return []
          })
      )
    )
    const allData = results.flat()
    console.log('Total suffix prefix items:', allData.length, allData)  // ← add this
    setSuffixPrefixOptions(
      allData.map((s) => ({
        label: `${s.voucherType || ''} — ${s.prefix || ''}${s.suffix || ''}`.trim(),
        value: s.suffixPrefixId || s.id,
      }))
    )
  } catch (err) {
    console.error('Suffix Prefix Fetch Error:', err)
  } finally {
    setSuffixPrefixLoading(false)
  }
}, [yearId])

  useEffect(() => {
    fetchActiveYear()
    fetchEmployees()
    fetchLedgers()
  }, [fetchActiveYear, fetchEmployees, fetchLedgers])

  useEffect(() => { fetchSuffixPrefix() }, [fetchSuffixPrefix])

  /* ── Fetch edit data ── */
  const fetchEditData = useCallback(async () => {
    if (!advanceId) return
    setEditDataLoading(true)
    try {
      const res  = await axiosInstance.get(`/salaryadvancepayment-byId/${advanceId}`)
      const data = res.data
      setFormData({
        voucherNo:      data.voucherNo      || '',
        suffixPrefixId: data.suffixPrefixId || '',
        advanceNo:      data.advanceNo      || '',
        date:           formatDate(data.date),
        employeeId:     data.employeeId     || '',
        ledgerId:       data.ledgerId       || '',
        amount:         data.amount         || '',
        month:          data.month ? data.month.slice(0, 7) : '',
        narration:      data.narration      || '',
        chequeNo:       data.chequeNo       || '',
        chequeDate:     formatDate(data.chequeDate),
      })
      // populate profile if employee data comes with edit response
      // populate profile from edit response or fetch from employees list
      if (data.employee) {
        setSelectedEmployeeProfile(data.employee)
      } else if (data.employeeId) {
        // fetch employee details directly
        try {
          const empRes = await axiosInstance.post('/employees', { branchId: BRANCH_ID })
          const empList = empRes.data?.data || empRes.data || []
          const found = empList.find(
            (e) => String(e.employeeId || e.id) === String(data.employeeId)
          )
          if (found) setSelectedEmployeeProfile(found)
        } catch (err) {
          console.error('Failed to load employee profile for edit:', err)
        }
      }
    } catch (err) {
      console.error('Failed to fetch advance payment:', err)
      showToast.error(err?.response?.data?.message || 'Failed to load data')
    } finally {
      setEditDataLoading(false)
    }
  }, [advanceId])

  useEffect(() => {
    if (isEditMode) fetchEditData()
  }, [isEditMode, fetchEditData])

  /* ── Handlers ── */
  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev)   => ({ ...prev, [field]: '' }))
  }, [])

  /* ── Validation ── */
  const validate = useCallback(() => {
    const e = {}
    if (!formData.date)                            e.date       = t('common.validation.required', { field: t('salaryAdvancePaymentPage.form.date') })
    if (!formData.advanceNo?.toString().trim())    e.advanceNo  = t('common.validation.required', { field: t('salaryAdvancePaymentPage.form.advanceNo') })
    if (!formData.employeeId)                      e.employeeId = t('common.validation.required', { field: t('salaryAdvancePaymentPage.form.employeeId') })
    if (!formData.ledgerId)                        e.ledgerId   = t('common.validation.required', { field: t('salaryAdvancePaymentPage.form.ledgerId') })
    if (!formData.amount || Number(formData.amount) <= 0) e.amount = t('common.validation.required', { field: t('salaryAdvancePaymentPage.form.amount') })
    if (!formData.month)                           e.month      = t('common.validation.required', { field: t('salaryAdvancePaymentPage.form.month') })
    setErrors(e)
    return Object.keys(e).length === 0
  }, [formData, t])

  /* ── Save ── */
  const handleSave = useCallback(async () => {
    if (!validate()) return
    setLoading(true)
    try {
      const payload = {
        voucherNo:      formData.voucherNo || '1',
        suffixPrefixId: formData.suffixPrefixId || 1,
        advanceNo:      formData.advanceNo,
        date:           toISO(formData.date),
        employeeId:     Number(formData.employeeId),
        ledgerId:       Number(formData.ledgerId),
        amount:         parseFloat(formData.amount) || 0,
        month:          formData.month ? `${formData.month}-01T00:00:00` : null,
        narration:      formData.narration.trim(),
        chequeNo:       formData.chequeNo || '',
        chequeDate:     toISO(formData.chequeDate) || null,
        branchId:       BRANCH_ID,
        ...(isEditMode
          ? { ModifiedUser: userData?.id || 'admin' }
          : { CreatedUser:  userData?.id || 'admin' }),
      }
      if (isEditMode) {
        await axiosInstance.post(`/update-salaryadvancepayment/${advanceId}`, payload)
        showToast.success(t('salaryAdvancePaymentPage.toast.updated'))
        navigate('/payroll/master/salary-advance-payment')
      } else {
        await axiosInstance.post('/save-salaryadvancepayment', payload)
        showToast.success(t('salaryAdvancePaymentPage.toast.added'))
        handleReset()
      }
    } catch (err) {
      console.error('Save failed:', err)
      setErrors((prev) => ({
        ...prev,
        submit: err?.response?.data?.message || 'Save failed. Please try again.',
      }))
    } finally {
      setLoading(false)
    }
  }, [validate, formData, isEditMode, advanceId, userData, navigate, t])

  /* ── Reset ── */
  const handleReset = useCallback(() => {
    if (isEditMode) {
      fetchEditData()
    } else {
      setFormData(defaultForm)
      setErrors({})
      setSelectedEmployeeProfile(null)
    }
  }, [isEditMode, fetchEditData])

  /* ── Permission guard ── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  if (editDataLoading) {
    return (
      <div className="min-h-screen overflow-auto">
        <Navbar menus={menus} pageTitle={t('apps.payroll')} subTitle={t('salaryAdvancePaymentPage.title')} actionButtons={[]} />
        <Loading />
      </div>
    )
  }

  /* ── Profile field helper ── */
  const ProfileField = ({ label, value, half = false }) => (
    <div className={half ? 'w-1/2 px-1' : 'w-full px-1'}>
      <p className="text-xs text-gray-500 mb-0.5">{label}</p>
      <div className="border border-gray-200 rounded px-2 py-1.5 bg-white text-sm text-gray-800 min-h-[32px]">
        {value || 'NA'}
      </div>
    </div>
  )

  /* ── Render ── */
  return (
    <div className="flex flex-col h-screen overflow-hidden">

      <EmployeeSelectionModal
        isOpen={isEmployeeModalOpen}
        onClose={() => setIsEmployeeModalOpen(false)}
        onSelectEmployee={(emp) => {
          handleChange('employeeId', emp.employeeId || emp.id)
          setSelectedEmployeeProfile(emp)
          setIsEmployeeModalOpen(false)
        }}
        branchId={BRANCH_ID}
      />

      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle={
          isEditMode
            ? `${t('salaryAdvancePaymentPage.title')} - Edit #${formData.advanceNo || advanceId}`
            : t('salaryAdvancePaymentPage.title')
        }
        actionButtons={[
          {
            label: t('common.actions.cancel') || 'Cancel',
            onClick: () => navigate('/payroll/master/salary-advance-payment'),
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ),
          },
          {
            label: t('common.actions.reset') || 'Reset',
            onClick: handleReset,
            disabled: loading,
            variant: 'outline',
            icon: (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            ),
          },
          {
            label: loading
              ? isEditMode ? 'Updating...' : 'Saving...'
              : isEditMode ? t('common.actions.update') || 'Update' : t('common.actions.save') || 'Save',
            onClick:  handleSave,
            disabled: loading || (isEditMode ? !canEdit : !canAdd),
            variant:  'primary',
            icon: loading ? (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            ),
          },
        ]}
      />

      {/* ── Body ── */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3">

        {/* ── LEFT: Form ── */}
        <div className="flex-1 overflow-y-auto bg-white rounded shadow-sm border border-gray-200 p-4">

          {errors.submit && (
            <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{errors.submit}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-x-4 gap-y-3">

          {/* Employee Selection */}
<div className="col-span-2">
  <label className="block text-sm font-medium text-gray-700 mb-1">
    {t('salaryAdvancePaymentPage.form.employeeId')}
    <span className="text-red-500 ml-1">*</span>
  </label>

  <div className="flex items-center gap-2">
    <div
      className={`flex-1 px-3 py-2 text-sm border rounded-md bg-gray-50 min-h-[38px] flex items-center ${
        errors.employeeId ? 'border-red-500' : 'border-gray-300'
      }`}
    >
      {selectedEmployeeProfile?.employeeName ||
        selectedEmployeeProfile?.name ||
        'Select Employee'}
    </div>

    <button
      type="button"
      onClick={() => setIsEmployeeModalOpen(true)}
      disabled={employeeLoading}
      className="px-3 py-2 rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-600 disabled:opacity-50 transition shrink-0"
      title="Browse employees"
    >
      🔍
    </button>
  </div>

  {errors.employeeId && (
    <p className="mt-1 text-xs text-red-500">{errors.employeeId}</p>
  )}
</div>

            {/* Row 1 */}
            <TextInput
              label={t('salaryAdvancePaymentPage.form.advanceNo')}
              value={formData.advanceNo}
              onChange={(e) => handleChange('advanceNo', e.target.value)}
              required
              error={errors.advanceNo}
              size="sm"
            />
            <TextInput
              label={t('salaryAdvancePaymentPage.form.date')}
              type="date"
              value={formData.date}
              onChange={(e) => handleChange('date', e.target.value)}
              required
              error={errors.date}
              size="sm"
            />

            {/* Row 2 */}
            <TextInput
              label={t('salaryAdvancePaymentPage.form.month')}
              type="month"
              value={formData.month ? formData.month.slice(0, 7) : ''}
              onChange={(e) => handleChange('month', e.target.value)}
              required
              error={errors.month}
              size="sm"
            />
            <Dropdown
              label={t('salaryAdvancePaymentPage.form.ledgerId')}
              options={ledgerOptions}
              value={formData.ledgerId}
              onChange={(val) => handleChange('ledgerId', val)}
              placeholder={ledgerLoading ? 'Loading...' : 'Select Bank/Cash'}
              searchable
              required
              error={errors.ledgerId}
              disabled={ledgerLoading}
              size="sm"
            />

            {/* Row 3 */}
            <TextInput
              label={t('salaryAdvancePaymentPage.form.amount')}
              type="number"
              value={formData.amount}
              onChange={(e) => handleChange('amount', e.target.value)}
              required
              error={errors.amount}
              placeholder="0.00"
              size="sm"
            />
            <Dropdown
              label={t('salaryAdvancePaymentPage.form.suffixPrefixId')}
              options={suffixPrefixOptions}
              value={formData.suffixPrefixId}
              onChange={(val) => handleChange('suffixPrefixId', val)}
              placeholder={suffixPrefixLoading ? 'Loading...' : 'Select Prefix'}
              searchable
              disabled={suffixPrefixLoading}
              size="sm"
            />

            {/* Row 4 */}
            <TextInput
              label={t('salaryAdvancePaymentPage.form.chequeNo')}
              value={formData.chequeNo}
              onChange={(e) => handleChange('chequeNo', e.target.value)}
              placeholder="Enter Cheque No"
              size="sm"
            />
            <TextInput
              label={t('salaryAdvancePaymentPage.form.chequeDate')}
              type="date"
              value={formData.chequeDate}
              onChange={(e) => handleChange('chequeDate', e.target.value)}
              size="sm"
            />

            {/* Row 5 — narration full width */}
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t('salaryAdvancePaymentPage.form.narration')}
              </label>
              <textarea
                value={formData.narration}
                onChange={(e) => handleChange('narration', e.target.value)}
                placeholder="Enter Narration"
                rows={3}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md
                           focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500
                           resize-none placeholder-gray-400"
              />
            </div>

          </div>
        </div>

        {/* ── RIGHT: Employee Profile ── */}
        <div className="w-[380px] flex-shrink-0 overflow-y-auto rounded shadow-sm border border-gray-200">

          {/* Header */}
          <div className="bg-[#0f2d55] text-white px-4 py-2.5 text-sm font-semibold tracking-wide">
            Employee Profile
          </div>

          {!selectedEmployeeProfile ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2 bg-white">
              <svg className="w-10 h-10 opacity-25" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <p className="text-xs">Select an employee to view profile</p>
            </div>
          ) : (
            <div className="bg-white p-3 space-y-2">

              {/* Name + Photo row */}
              <div className="flex gap-2">
                <div className="flex-1 space-y-2">
                  <ProfileField label="Name"        value={selectedEmployeeProfile.employeeName || selectedEmployeeProfile.name} />
                  <ProfileField label="Designation" value={selectedEmployeeProfile.designationName || selectedEmployeeProfile.designationId || selectedEmployeeProfile.designation} />
                  <ProfileField label="Category"    value={selectedEmployeeProfile.EmployeeCategory || selectedEmployeeProfile.employeeCategory} />
                </div>
                {/* Photo box */}
                <div className="w-24 flex-shrink-0">
                  <p className="text-xs text-gray-500 mb-0.5">Photo</p>
                  <div className="border border-gray-200 rounded w-24 h-24 flex items-center justify-center bg-gray-50 overflow-hidden">
                    {(() => {
                      const photoRaw =
                        selectedEmployeeProfile.empPhoto   ||
                        selectedEmployeeProfile.photo      ||
                        selectedEmployeeProfile.Photo      ||
                        selectedEmployeeProfile.photoUrl   ||
                        selectedEmployeeProfile.photo_url  ||
                        null
                      const resolvedPhoto = photoRaw
                        ? (photoRaw.startsWith('http') || photoRaw.startsWith('blob')
                            ? photoRaw
                            : `${axiosInstance.defaults.baseURL?.replace(/\/$/, '')}/storage/${photoRaw.replace(/^\//, '')}`)
                        : null
                      return resolvedPhoto ? (
                        <img src={resolvedPhoto} alt="Employee" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-3xl font-bold text-blue-300">
                          {(selectedEmployeeProfile.employeeName || selectedEmployeeProfile.name || '?')[0].toUpperCase()}
                        </span>
                      )
                    })()}
                  </div>
                </div>
              </div>

              {/* Two-column fields */}
              <div className="flex flex-wrap -mx-1 gap-y-2">
                <ProfileField label="Employee Code" value={selectedEmployeeProfile.employeeCode || selectedEmployeeProfile.code} half />
                <ProfileField label="Mobile"        value={selectedEmployeeProfile.mobileNo || selectedEmployeeProfile.mobile} half />
                <ProfileField label="Email"         value={selectedEmployeeProfile.email} half />
                <ProfileField label="Join Date"     value={selectedEmployeeProfile.joiningDate ? new Date(selectedEmployeeProfile.joiningDate).toLocaleDateString() : null} half />
                <ProfileField label="Gender"        value={selectedEmployeeProfile.gender} half />
                <ProfileField label="Blood Group"   value={selectedEmployeeProfile.bloodGroup} half />
                <ProfileField label="Status"        value={selectedEmployeeProfile.active !== undefined ? (selectedEmployeeProfile.active ? 'Active' : 'Inactive') : null} half />
                <ProfileField label="Phone"         value={selectedEmployeeProfile.phoneNo || selectedEmployeeProfile.phone} half />
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  )
}

export default SalaryAdvancePaymentForm