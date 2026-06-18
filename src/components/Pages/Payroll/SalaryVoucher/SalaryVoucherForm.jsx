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
import { FaTrash, FaPlus } from 'react-icons/fa'
import EmployeeSelectionModal from '../Salaryadvancepayment/EmployeeSelectionModal'

const BRANCH_ID = 1

const defaultPayhead = { PayheadId: '', Amount: '' }

const defaultForm = {
  VoucherNo:       '',
  Date:            new Date().toISOString().split('T')[0],
  Month:           new Date().toISOString().split('T')[0],
  SalaryDate:      new Date().toISOString().split('T')[0],
  Narration:       '',
  FinancialYearId: null,
  LedgerId:        '',
  EmployeeId:      '',
  Bonus:           '',
  Deduction:       '',
  Lop:             0,
  Salary:          '',
}

const SalaryVoucherForm = () => {
  const { salaryMasterId } = useParams()
  const isEditMode = Boolean(salaryMasterId) && salaryMasterId !== 'undefined'
  const { t }        = useTranslation()
  const navigate     = useNavigate()
  const { userData } = useSelector((state) => state.auth)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus      = payrollApp?.menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('salaryvoucher')

  /* ── State ── */
  const [formData, setFormData]               = useState(defaultForm)
  const [payheads, setPayheads]               = useState([{ ...defaultPayhead }])
  const [errors, setErrors]                   = useState({})
  const [payheadErrors, setPayheadErrors]     = useState([])
  const [loading, setLoading]                 = useState(false)
  const [editDataLoading, setEditDataLoading] = useState(false)

  // ── Employee modal & profile ── (added)
  const [isEmployeeModalOpen, setIsEmployeeModalOpen]       = useState(false)
  const [selectedEmployeeProfile, setSelectedEmployeeProfile] = useState(null)

  /* ── Dropdown options ── */
  const [employeeLoading, setEmployeeLoading] = useState(false) // kept for edit-mode fetch
  const [ledgerOptions, setLedgerOptions]     = useState([])
  const [ledgerLoading, setLedgerLoading]     = useState(false)
  const [payheadOptions, setPayheadOptions]   = useState([])
  const [payheadLoading, setPayheadLoading]   = useState(false)

  const toISO = (d) => (d ? `${d}T00:00:00` : null)

  /* ── Fetch dropdowns ── */
  // Kept for edit-mode employee profile resolution
  const fetchEmployeeList = useCallback(async () => {
    try {
      const res  = await axiosInstance.post('/employees', { branchId: BRANCH_ID })
      return res.data?.data || res.data || []
    } catch (err) {
      console.error(err)
      return []
    }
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

  const fetchPayheads = useCallback(async () => {
    setPayheadLoading(true)
    try {
      const res  = await axiosInstance.post('/getall-payhead', { branchId: BRANCH_ID })
      const data = res.data?.data || res.data || []
      setPayheadOptions(data.map((p) => ({ label: p.payheadName || p.name, value: p.payheadId || p.id })))
    } catch (err) { console.error(err) }
    finally { setPayheadLoading(false) }
  }, [])

  useEffect(() => {
    fetchLedgers()
    fetchPayheads()
  }, [fetchLedgers, fetchPayheads])

  /* ── Fetch edit data ── */
  const fetchEditData = useCallback(async () => {
    if (!salaryMasterId || salaryMasterId === 'undefined') return
    setEditDataLoading(true)
    try {
      const res    = await axiosInstance.get(`/get-salarymaster-byId/${salaryMasterId}`)
      console.log('Edit data:', res.data)
      const master = res.data?.SalaryMaster
      const det1   = res.data?.SalaryDetails1?.[0]
      const dets   = Object.values(res.data?.SalaryDetails2 ?? {})?.[0] ?? []

      setFormData({
        VoucherNo:       master.VoucherNo       || '',
        Date:            (master.Date           || '').split('T')[0],
        Month:           (master.Month          || '').split('T')[0],
        SalaryDate:      (det1?.SalaryDate      || '').split('T')[0],
        Narration:       master.Narration       || '',
        FinancialYearId: master.FinancialYearId || null,
        LedgerId:        master.LedgerId        || '',
        EmployeeId:      det1?.EmployeeId       || '',
        Bonus:           det1?.Bonus            || '',
        Deduction:       det1?.Deduction        || '',
        Lop:             det1?.Lop              ?? 0,
        Salary:          det1?.Salary           || '',
      })

      if (dets.length) {
        setPayheads(dets.map((d) => ({
          PayheadId: d.PayheadId || d.payheadId || '',
          Amount:    d.Amount    || d.amount    || '',
        })))
      }

      // ── Resolve employee profile for edit mode ──
      if (det1?.EmployeeId) {
        setEmployeeLoading(true)
        const empList = await fetchEmployeeList()
        const found = empList.find(
          (e) => String(e.employeeId || e.id) === String(det1.EmployeeId)
        )
        if (found) setSelectedEmployeeProfile(found)
        setEmployeeLoading(false)
      }
    } catch (err) {
      console.error('Failed to fetch:', err)
      showToast.error(err?.response?.data?.message || 'Failed to load data')
    } finally {
      setEditDataLoading(false)
    }
  }, [salaryMasterId, fetchEmployeeList])

  useEffect(() => {
    if (isEditMode) fetchEditData()
  }, [isEditMode, fetchEditData])

  /* ── Handlers ── */
  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev)   => ({ ...prev, [field]: '' }))
  }, [])

  const handlePayheadChange = useCallback((index, field, value) => {
    setPayheads((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
    setPayheadErrors((prev) => {
      const updated = [...prev]
      if (updated[index]) updated[index] = { ...updated[index], [field]: '' }
      return updated
    })
  }, [])

  const addPayheadRow    = useCallback(() => setPayheads((prev) => [...prev, { ...defaultPayhead }]), [])
  const removePayheadRow = useCallback((index) => {
    setPayheads((prev)      => prev.filter((_, i) => i !== index))
    setPayheadErrors((prev) => prev.filter((_, i) => i !== index))
  }, [])

  /* ── Validation ── */
  const validate = useCallback(() => {
    const e  = {}
    const pe = payheads.map(() => ({}))
    let valid = true

    if (!formData.VoucherNo?.trim()) { e.VoucherNo = 'Voucher No is required'; valid = false }
    if (!formData.Date)              { e.Date       = 'Date is required';       valid = false }
    if (!formData.Month)             { e.Month      = 'Month is required';      valid = false }
    if (!formData.EmployeeId)        { e.EmployeeId = 'Employee is required';   valid = false }
    if (!formData.LedgerId)          { e.LedgerId   = 'Ledger is required';     valid = false }
    if (!formData.Salary || Number(formData.Salary) <= 0) { e.Salary = 'Salary is required'; valid = false }

    payheads.forEach((row, i) => {
      if (!row.PayheadId)                          { pe[i].PayheadId = 'Payhead required'; valid = false }
      if (!row.Amount || Number(row.Amount) <= 0)  { pe[i].Amount    = 'Amount required';  valid = false }
    })

    setErrors(e)
    setPayheadErrors(pe)
    return valid
  }, [formData, payheads])

  /* ── Reset ── */
  const handleReset = useCallback(() => {
    if (isEditMode) {
      fetchEditData()
    } else {
      setFormData(defaultForm)
      setPayheads([{ ...defaultPayhead }])
      setErrors({})
      setPayheadErrors([])
      setSelectedEmployeeProfile(null) // ← added
    }
  }, [isEditMode, fetchEditData])

  /* ── Save ── */
  const handleSave = useCallback(async () => {
    if (!validate()) return
    setLoading(true)
    try {
      const payload = {
        VoucherNo:       formData.VoucherNo,
        Date:            toISO(formData.Date),
        Month:           toISO(formData.Month),
        SalaryDate:      toISO(formData.SalaryDate),
        Narration:       formData.Narration.trim(),
        FinancialYearId: formData.FinancialYearId || null,
        LedgerId:        Number(formData.LedgerId),
        EmployeeId:      String(formData.EmployeeId),
        Bonus:           parseFloat(formData.Bonus)     || 0,
        Deduction:       parseFloat(formData.Deduction) || 0,
        Lop:             parseFloat(formData.Lop)       || 0,
        Salary:          parseFloat(formData.Salary)    || 0,
        branchId:        BRANCH_ID,
        SalaryDetails2:  payheads.map((p) => ({
          PayheadId: Number(p.PayheadId),
          Amount:    parseFloat(p.Amount) || 0,
        })),
        ...(isEditMode
          ? { ModifiedUser: String(userData?.id || 'admin'), SalaryDetails1Id: Number(salaryMasterId) }
          : { CreatedUser:  String(userData?.id || 'admin') }),
      }

      if (isEditMode) {
        await axiosInstance.post(`/update-salarymasteranddetails/${salaryMasterId}`, payload)
        showToast.success('Updated successfully')
        navigate('/payroll/salary-process')
      } else {
        await axiosInstance.post('/save-salarymasteranddetails', payload)
        showToast.success('Saved successfully')
        handleReset()
      }
    } catch (err) {
      console.error('Save failed:', err)
      setErrors((prev) => ({ ...prev, submit: err?.response?.data?.message || 'Save failed.' }))
    } finally {
      setLoading(false)
    }
  }, [validate, formData, payheads, isEditMode, salaryMasterId, userData, navigate, handleReset])

  /* ── Guards ── */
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
        <Navbar menus={menus} pageTitle={t('apps.payroll')} subTitle="Salary Master" actionButtons={[]} />
        <Loading />
      </div>
    )
  }

  /* ── Profile field helper ── (added) */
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
    <div className="flex flex-col h-screen overflow-hidden"> {/* ← changed to flex col + full height */}

      {/* ── Employee Selection Modal ── (added) */}
      <EmployeeSelectionModal
        isOpen={isEmployeeModalOpen}
        onClose={() => setIsEmployeeModalOpen(false)}
        onSelectEmployee={(emp) => {
          handleChange('EmployeeId', emp.employeeId || emp.id)
          setSelectedEmployeeProfile(emp)
          setIsEmployeeModalOpen(false)
        }}
        branchId={BRANCH_ID}
      />

      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle={isEditMode ? 'Salary Master - Edit' : 'Salary Master'}
        actionButtons={[
          {
            label: 'Cancel',
            onClick: () => navigate('/payroll/salary-process'),
            disabled: loading,
            variant: 'outline',
            icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
          },
          {
            label: t('common.actions.reset') || 'Reset',
            onClick: handleReset,
            disabled: loading,
            variant: 'outline',
            icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>,
          },
          {
            label: loading ? (isEditMode ? 'Updating...' : 'Saving...') : (isEditMode ? 'Update' : 'Save'),
            onClick: handleSave,
            disabled: loading || (isEditMode ? !canEdit : !canAdd),
            variant: 'primary',
            icon: loading
              ? <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
              : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>,
          },
        ]}
      />

      {/* ── Body: left form + right profile ── */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3">

        {/* ── LEFT: Form ── */}
        <div className="flex-1 overflow-y-auto space-y-3">

          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{errors.submit}</p>
            </div>
          )}

          {/* ── Header fields ── */}
          <div className="bg-white shadow-sm border border-gray-200 rounded p-4">
            <div className="grid grid-cols-4 gap-x-4 gap-y-3">

              {/* Employee — browse button pattern (replaces Dropdown) */}
              <div className="col-span-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employee <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <div
                    className={`flex-1 px-3 py-2 text-sm border rounded-md bg-gray-50 min-h-[38px] flex items-center ${
                      errors.EmployeeId ? 'border-red-500' : 'border-gray-300'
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
                {errors.EmployeeId && (
                  <p className="mt-1 text-xs text-red-500">{errors.EmployeeId}</p>
                )}
              </div>

              <TextInput
                label="Voucher No"
                value={formData.VoucherNo}
                onChange={(e) => handleChange('VoucherNo', e.target.value)}
                required
                error={errors.VoucherNo}
                size="sm"
              />
              <TextInput
                label="Date"
                type="date"
                value={formData.Date}
                onChange={(e) => handleChange('Date', e.target.value)}
                required
                error={errors.Date}
                size="sm"
              />
              <TextInput
                label="Month"
                type="date"
                value={formData.Month}
                onChange={(e) => handleChange('Month', e.target.value)}
                required
                error={errors.Month}
                size="sm"
              />
              <TextInput
                label="Salary Date"
                type="date"
                value={formData.SalaryDate}
                onChange={(e) => handleChange('SalaryDate', e.target.value)}
                size="sm"
              />

              <Dropdown
                label="Ledger (Bank/Cash)"
                options={ledgerOptions}
                value={formData.LedgerId}
                onChange={(val) => handleChange('LedgerId', val)}
                placeholder={ledgerLoading ? 'Loading...' : 'Select Ledger'}
                searchable
                required
                error={errors.LedgerId}
                disabled={ledgerLoading}
                size="sm"
              />
              <TextInput
                label="Salary"
                type="number"
                value={formData.Salary}
                onChange={(e) => handleChange('Salary', e.target.value)}
                required
                error={errors.Salary}
                placeholder="0.00"
                size="sm"
              />
              <TextInput
                label="Bonus"
                type="number"
                value={formData.Bonus}
                onChange={(e) => handleChange('Bonus', e.target.value)}
                placeholder="0.00"
                size="sm"
              />
              <TextInput
                label="Deduction"
                type="number"
                value={formData.Deduction}
                onChange={(e) => handleChange('Deduction', e.target.value)}
                placeholder="0.00"
                size="sm"
              />
              <TextInput
                label="LOP (Loss of Pay)"
                type="number"
                value={formData.Lop}
                onChange={(e) => handleChange('Lop', e.target.value)}
                placeholder="0"
                size="sm"
              />

              <div className="col-span-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Narration</label>
                <textarea
                  value={formData.Narration}
                  onChange={(e) => handleChange('Narration', e.target.value)}
                  placeholder="Enter Narration"
                  rows={2}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md resize-none
                             placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* ── Payhead Details ── (unchanged) */}
          <div className="bg-white shadow-sm border border-gray-200 rounded p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700">Pay Head Details</h3>
              <button
                type="button"
                onClick={addPayheadRow}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white
                           bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
              >
                <FaPlus size={10} /> Add Row
              </button>
            </div>

            <div className="grid bg-gray-50 border border-gray-200 rounded-t"
              style={{ gridTemplateColumns: '60px 1fr 160px 60px' }}>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Sl No</div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">
                Pay Head <span className="text-red-500">*</span>
              </div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">
                Amount <span className="text-red-500">*</span>
              </div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 text-center">Action</div>
            </div>

            {payheads.map((row, index) => (
              <div
                key={index}
                className="grid border-b border-l border-r border-gray-200 hover:bg-gray-50"
                style={{ gridTemplateColumns: '60px 1fr 160px 60px', position: 'relative', zIndex: payheads.length - index + 1 }}
              >
                <div className="px-3 py-1.5 text-center text-xs text-gray-500 border-r border-gray-200 flex items-center justify-center">
                  {index + 1}
                </div>
                <div className="px-2 py-1 border-r border-gray-200" style={{ position: 'relative', zIndex: 100 }}>
                  <Dropdown
                    options={payheadOptions}
                    value={row.PayheadId}
                    onChange={(val) => handlePayheadChange(index, 'PayheadId', val)}
                    placeholder={payheadLoading ? 'Loading...' : 'Select Pay Head'}
                    searchable
                    disabled={payheadLoading}
                    size="sm"
                    error={payheadErrors[index]?.PayheadId}
                  />
                </div>
                <div className="px-2 py-1 border-r border-gray-200 flex flex-col justify-center">
                  <input
                    type="number"
                    value={row.Amount}
                    onChange={(e) => handlePayheadChange(index, 'Amount', e.target.value)}
                    placeholder="0.00"
                    className={`w-full px-2 py-1.5 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-blue-500
                      ${payheadErrors[index]?.Amount ? 'border-red-400' : 'border-gray-300'}`}
                  />
                  {payheadErrors[index]?.Amount && (
                    <p className="text-xs text-red-500 mt-0.5">{payheadErrors[index].Amount}</p>
                  )}
                </div>
                <div className="px-2 py-1 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => removePayheadRow(index)}
                    disabled={payheads.length === 1}
                    className="p-1.5 text-red-500 hover:text-red-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <FaTrash size={13} />
                  </button>
                </div>
              </div>
            ))}

            <div className="mt-3 flex justify-end gap-8 text-sm font-medium text-gray-700 border-t border-gray-200 pt-3">
              <span>
                Net Salary:{' '}
                <span className="text-blue-600 font-semibold">
                  {(
                    (parseFloat(formData.Salary)    || 0) +
                    (parseFloat(formData.Bonus)     || 0) -
                    (parseFloat(formData.Deduction) || 0) -
                    (parseFloat(formData.Lop)       || 0)
                  ).toFixed(2)}
                </span>
              </span>
              <span>
                Total Pay Heads:{' '}
                <span className="text-green-600">
                  {payheads.reduce((sum, r) => sum + (parseFloat(r.Amount) || 0), 0).toFixed(2)}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* ── RIGHT: Employee Profile ── (added) */}
        <div className="w-[380px] flex-shrink-0 overflow-y-auto rounded shadow-sm border border-gray-200 self-start">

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
                {/* Photo */}
                <div className="w-24 flex-shrink-0">
                  <p className="text-xs text-gray-500 mb-0.5">Photo</p>
                  <div className="border border-gray-200 rounded w-24 h-24 flex items-center justify-center bg-gray-50 overflow-hidden">
                    {(() => {
                      const photoRaw =
                        selectedEmployeeProfile.empPhoto  ||
                        selectedEmployeeProfile.photo     ||
                        selectedEmployeeProfile.Photo     ||
                        selectedEmployeeProfile.photoUrl  ||
                        selectedEmployeeProfile.photo_url ||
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
                <ProfileField label="Mobile"        value={selectedEmployeeProfile.mobileNo     || selectedEmployeeProfile.mobile} half />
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

export default SalaryVoucherForm