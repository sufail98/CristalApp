import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import Loading from '../../../Common/Loading'
import NoAccess from '../../../Common/NoAccess'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'

const BRANCH_ID = 1

const defaultForm = {
  date:      new Date().toISOString().split('T')[0],
  // month input uses YYYY-MM format
  month:     new Date().toISOString().split('T')[0].slice(0, 7),
  narration: '',
}

const makeEmptyRow = (emp) => ({
  employeeId:         emp.value,
  employeeName:       emp.label,
  employeeCode:       emp.code || '',
  bonus:              '',
  deduction:          '',
  bonusNarration:     '',
  deductionNarration: '',
})

const BonusDeductionForm = () => {
  const { masterId } = useParams()
  const isEditMode   = Boolean(masterId)

  const { t }    = useTranslation()
  const navigate = useNavigate()
  const { userData } = useSelector((state) => state.auth)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus      = payrollApp?.menus || []

  const {
    canAdd, canEdit, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('bonusdeductionmaster')

  /* ── State ── */
  const [formData, setFormData]               = useState(defaultForm)
  const [details, setDetails]                 = useState([])
  const [errors, setErrors]                   = useState({})
  const [detailErrors, setDetailErrors]       = useState([])
  const [loading, setLoading]                 = useState(false)
  const [editDataLoading, setEditDataLoading] = useState(false)
  const [employeeLoading, setEmployeeLoading] = useState(false)

  /* ── Helpers ── */
  // For date fields: extract YYYY-MM-DD
  const formatDate  = (d) => (d ? d.split('T')[0].split(' ')[0] : '')
  // For month fields: extract YYYY-MM
  const formatMonth = (d) => (d ? d.split('T')[0].split(' ')[0].slice(0, 7) : '')

  const toISO       = (d) => (d ? `${d}T00:00:00` : null)
  // Month value is YYYY-MM, convert to YYYY-MM-01T00:00:00
  const monthToISO  = (m) => (m ? `${m}-01T00:00:00` : null)

  /* ── Fetch employees and build rows ── */
  const fetchEmployees = useCallback(async (existingDetails = []) => {
    setEmployeeLoading(true)
    try {
      const res  = await axiosInstance.post('/employees', { branchId: BRANCH_ID })
      const data = res.data?.data || res.data || []

      const rows = data.map((e) => {
        const empId   = e.employeeId || e.id
        const empName = e.employeeName || e.name
        const empCode = e.employeeCode || e.code || ''

        // In edit mode, merge saved values if this employee has a detail row
        const saved = existingDetails.find((d) => String(d.employeeId) === String(empId))

        return {
          employeeId:         empId,
          employeeName:       empName,
          employeeCode:       empCode,
          bonus:              saved?.bonus              ?? '',
          deduction:          saved?.deduction          ?? '',
          bonusNarration:     saved?.bonusNarration     ?? '',
          deductionNarration: saved?.deductionNarration ?? '',
        }
      })

      setDetails(rows)
    } catch (err) {
      console.error(err)
    } finally {
      setEmployeeLoading(false)
    }
  }, [])

  /* ── Fetch edit data, then load employees with pre-filled values ── */
  const fetchEditData = useCallback(async () => {
    if (!masterId) return
    setEditDataLoading(true)
    try {
      const res    = await axiosInstance.get(`/bonusdeductionmaster-byId/${masterId}`)
      const master = res.data?.master
      const dets   = res.data?.details ?? []
      console.log(res.data)

      setFormData({
        date:      formatDate(master.date),
        month:     formatMonth(master.month),
        narration: master.narration || '',
      })

      // Fetch employees and merge saved detail values
      await fetchEmployees(dets)
    } catch (err) {
      console.error('Failed to fetch:', err)
      showToast.error(err?.response?.data?.message || 'Failed to load data')
    } finally {
      setEditDataLoading(false)
    }
  }, [masterId, fetchEmployees])

  useEffect(() => {
    if (isEditMode) {
      fetchEditData()
    } else {
      fetchEmployees()
    }
  }, [isEditMode, fetchEditData, fetchEmployees])

  /* ── Header handlers ── */
  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev)   => ({ ...prev, [field]: '' }))
  }, [])

  /* ── Detail row handler ── */
  const handleDetailChange = useCallback((index, field, value) => {
    setDetails((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
    setDetailErrors((prev) => {
      const updated = [...prev]
      if (updated[index]) updated[index] = { ...updated[index], [field]: '' }
      return updated
    })
  }, [])

  /* ── Validation ── */
  const validate = useCallback(() => {
    const e  = {}
    const de = details.map(() => ({}))
    let valid = true

    if (!formData.date)          { e.date = 'Date is required';   valid = false }
    if (!formData.month)         { e.month = 'Month is required'; valid = false }
    if (!formData.narration?.trim()) { e.narration = 'Narration is required'; valid = false }

    // At least one employee must have bonus or deduction filled
    const anyFilled = details.some((r) => r.bonus || r.deduction)
    if (!anyFilled) {
      e.submit = 'Enter bonus or deduction for at least one employee.'
      valid = false
    }

    setErrors(e)
    setDetailErrors(de)
    return valid
  }, [formData, details])

  /* ── Reset ── */
  const handleReset = useCallback(() => {
    if (isEditMode) {
      fetchEditData()
    } else {
      setFormData(defaultForm)
      setErrors({})
      setDetailErrors([])
      fetchEmployees()
    }
  }, [isEditMode, fetchEditData, fetchEmployees])

  /* ── Save ── */
  const handleSave = useCallback(async () => {
    if (!validate()) return
    setLoading(true)
    try {
      // Only send rows that have bonus or deduction values
      const filledDetails = details
        .filter((d) => d.bonus || d.deduction)
        .map((d) => ({
          employeeId:         Number(d.employeeId),
          bonus:              parseFloat(d.bonus)     || 0,
          deduction:          parseFloat(d.deduction) || 0,
          bonusNarration:     d.bonusNarration     || '',
          deductionNarration: d.deductionNarration || '',
        }))

      const payload = {
        date:      toISO(formData.date),
        month:     monthToISO(formData.month),
        narration: formData.narration.trim(),
        branchId:  BRANCH_ID,
        details:   filledDetails,
        ...(isEditMode
          ? { ModifiedUser: userData?.id || 'admin' }
          : { CreatedUser:  userData?.id || 'admin' }),
      }

      if (isEditMode) {
        await axiosInstance.post(`/update-bonusdeductionmaster/${masterId}`, payload)
        showToast.success('Updated successfully')
        navigate('/payroll/master/bonus-deduction')
      } else {
        await axiosInstance.post('/save-bonusdeductionmaster', payload)
        showToast.success('Saved successfully')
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
  }, [validate, formData, details, isEditMode, masterId, userData, navigate, handleReset])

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
        <Navbar menus={menus} pageTitle={t('apps.payroll')} subTitle="Bonus & Deduction" actionButtons={[]} />
        <Loading />
      </div>
    )
  }

  /* ── Render ── */
  return (
    <div className="min-h-screen overflow-auto">
      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle={isEditMode ? 'Bonus & Deduction - Edit' : 'Bonus & Deduction'}
        actionButtons={[
          {
            label: 'Cancel',
            onClick: () => navigate('/payroll/master/bonus-deduction'),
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
              : isEditMode ? 'Update' : 'Save',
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

      <div className="p-1">
        {/* Global error */}
        {errors.submit && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{errors.submit}</p>
          </div>
        )}

        {/* ── Header ── */}
        <div className="bg-white shadow-sm border border-gray-200 p-4 mb-1">
          <div className="grid grid-cols-3 gap-x-4 gap-y-3">
            <TextInput
              label="Date"
              type="date"
              value={formData.date}
              onChange={(e) => handleChange('date', e.target.value)}
              required
              error={errors.date}
              size="sm"
            />

            <TextInput
              label="Month"
              type="month"
              value={formData.month}
              onChange={(e) => handleChange('month', e.target.value)}
              required
              error={errors.month}
              size="sm"
            />

            <div className="col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Narration <span className="text-red-500">*</span>
              </label>
              <textarea
                value={formData.narration}
                onChange={(e) => handleChange('narration', e.target.value)}
                placeholder="Enter Narration"
                rows={2}
                className={`w-full px-3 py-2 text-sm border rounded-md resize-none placeholder-gray-400
                  focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500
                  ${errors.narration ? 'border-red-400' : 'border-gray-300'}`}
              />
              {errors.narration && (
                <p className="text-xs text-red-500 mt-1">{errors.narration}</p>
              )}
            </div>
          </div>
        </div>

        {/* ── Employee Table ── */}
        <div className="bg-white shadow-sm border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Employee Details</h3>

          {employeeLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mr-2" />
              <span className="text-sm text-gray-500">Loading employees...</span>
            </div>
          ) : (
            <div className="overflow-auto">
              {/* Header */}
              <div
                className="grid bg-gray-50 border border-gray-200 rounded-t"
                style={{ gridTemplateColumns: '60px 180px 120px 110px 110px 1fr 1fr' }}
              >
                <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Sl No</div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Employee Name</div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Employee Code</div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Bonus</div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Deduction</div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Bonus Narration</div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-600">Deduction Narration</div>
              </div>

              {/* Rows */}
              {details.map((row, index) => (
                <div
                  key={row.employeeId}
                  className="grid border-b border-l border-r border-gray-200 hover:bg-blue-50/30 transition-colors"
                  style={{ gridTemplateColumns: '60px 180px 120px 110px 110px 1fr 1fr' }}
                >
                  {/* # */}
                  <div className="px-3 py-1.5 text-xs text-gray-500 border-r border-gray-200 flex items-center justify-center">
                    {index + 1}
                  </div>

                  {/* Employee Name — read-only */}
                  <div className="px-3 py-1.5 text-sm text-gray-800 border-r border-gray-200 flex items-center">
                    {row.employeeName}
                  </div>

                  {/* Employee Code — read-only */}
                  <div className="px-3 py-1.5 text-sm text-gray-600 border-r border-gray-200 flex items-center">
                    {row.employeeCode}
                  </div>

                  {/* Bonus */}
                  <div className="px-2 py-1 border-r border-gray-200 flex flex-col justify-center">
                    <input
                      type="number"
                      value={row.bonus}
                      onChange={(e) => handleDetailChange(index, 'bonus', e.target.value)}
                      placeholder="0.00"
                      className={`w-full px-2 py-1.5 text-sm border rounded focus:outline-none
                        focus:ring-1 focus:ring-blue-500
                        ${detailErrors[index]?.bonus ? 'border-red-400' : 'border-gray-300'}`}
                    />
                    {detailErrors[index]?.bonus && (
                      <p className="text-xs text-red-500 mt-0.5">{detailErrors[index].bonus}</p>
                    )}
                  </div>

                  {/* Deduction */}
                  <div className="px-2 py-1 border-r border-gray-200 flex items-center">
                    <input
                      type="number"
                      value={row.deduction}
                      onChange={(e) => handleDetailChange(index, 'deduction', e.target.value)}
                      placeholder="0.00"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded
                                 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  {/* Bonus Narration */}
                  <div className="px-2 py-1 border-r border-gray-200 flex items-center">
                    <input
                      type="text"
                      value={row.bonusNarration}
                      onChange={(e) => handleDetailChange(index, 'bonusNarration', e.target.value)}
                      placeholder="Bonus narration"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded
                                 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>

                  

                  {/* Deduction Narration */}
                  <div className="px-2 py-1 flex items-center">
                    <input
                      type="text"
                      value={row.deductionNarration}
                      onChange={(e) => handleDetailChange(index, 'deductionNarration', e.target.value)}
                      placeholder="Deduction narration"
                      className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded
                                 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
              ))}

              {details.length === 0 && !employeeLoading && (
                <div className="text-center py-8 text-sm text-gray-400 border border-t-0 border-gray-200 rounded-b">
                  No employees found.
                </div>
              )}
            </div>
          )}

          {/* Totals */}
          <div className="mt-3 flex justify-end gap-8 text-sm font-medium text-gray-700 border-t border-gray-200 pt-3">
            <span>
              Total Bonus:{' '}
              <span className="text-green-600">
                {details.reduce((sum, r) => sum + (parseFloat(r.bonus) || 0), 0).toFixed(2)}
              </span>
            </span>
            <span>
              Total Deduction:{' '}
              <span className="text-red-600">
                {details.reduce((sum, r) => sum + (parseFloat(r.deduction) || 0), 0).toFixed(2)}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BonusDeductionForm