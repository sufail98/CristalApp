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

const defaultDetail = {
  payheadId: '',
  AmtOrPer: 'nw',     // 'nw' = number/amount, 'p' = percentage (adjust per backend convention)
  amount: '',
  payheadIdOf: '',    // reference payhead (when AmtOrPer is percentage of another payhead)
}

const defaultForm = {
  employeeId: '',
  date: new Date().toISOString().split('T')[0],
}

const amtOrPerOptions = [
  { value: 'nw', label: 'Amount' },
  { value: 'p', label: 'Percentage' },
]

const SalarySettingsForm = () => {
  const { id } = useParams()
  const isEditMode = Boolean(id) && id !== 'undefined'
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { userData } = useSelector((state) => state.auth)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus = payrollApp?.menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('salarysettings')

  /* ── State ── */
  const [formData, setFormData] = useState(defaultForm)
  const [details, setDetails] = useState([{ ...defaultDetail }])
  const [errors, setErrors] = useState({})
  const [detailErrors, setDetailErrors] = useState([])
  const [loading, setLoading] = useState(false)
  const [editDataLoading, setEditDataLoading] = useState(false)

  /* ── Employee Modal ── */
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false)
  const [selectedEmployeeProfile, setSelectedEmployeeProfile] = useState(null)
  const [employeeLoading, setEmployeeLoading] = useState(false)

  /* ── Dropdowns ── */
  const [payheadOptions, setPayheadOptions] = useState([])
  const [payheadLoading, setPayheadLoading] = useState(false)

  /* ── Fetch Helpers ── */
  const fetchEmployeeList = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/employees', { branchId: BRANCH_ID })
      return res.data?.data || res.data || []
    } catch (err) {
      console.error(err)
      return []
    }
  }, [])

  const fetchPayheads = useCallback(async () => {
    setPayheadLoading(true)
    try {
      const res = await axiosInstance.post('/getall-payhead', { branchId: BRANCH_ID })
      const data = res.data?.data || res.data || []
      setPayheadOptions(
        data.map((p) => ({
          label: p.payheadName || p.name,
          value: p.payheadId || p.id,
        }))
      )
    } catch (err) {
      console.error(err)
    } finally {
      setPayheadLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPayheads()
  }, [fetchPayheads])

  /* ── Fetch Edit Data ── */
  const fetchEditData = useCallback(async () => {
    if (!id || id === 'undefined') return
    setEditDataLoading(true)
    try {
      const res = await axiosInstance.get(`/salarysettings-byId/${id}`)
      console.log('Edit data:', res.data)

      const master = res.data?.master || res.data?.SalarySettings || res.data
      const detailsData = res.data?.details || res.data?.SalarySettingsDetails || []

      setFormData({
        employeeId: master?.employeeId || master?.EmployeeId || '',
        date: (master?.date || master?.Date || '').split('T')[0] ||
          new Date().toISOString().split('T')[0],
      })

      if (Array.isArray(detailsData) && detailsData.length) {
        setDetails(
          detailsData.map((d) => ({
            payheadId: d.payheadId || d.PayheadId || '',
            AmtOrPer: d.AmtOrPer || d.amtOrPer || 'nw',
            amount: d.amount || d.Amount || '',
            payheadIdOf: d.payheadIdOf || d.PayheadIdOf || '',
          }))
        )
      }

      // Resolve employee profile
      const empId = master?.employeeId || master?.EmployeeId
      if (empId) {
        setEmployeeLoading(true)
        const empList = await fetchEmployeeList()
        const found = empList.find(
          (e) => String(e.employeeId || e.id) === String(empId)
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
  }, [id, fetchEmployeeList])

  useEffect(() => {
    if (isEditMode) fetchEditData()
  }, [isEditMode, fetchEditData])

  /* ── Handlers ── */
  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }, [])

  const handleDetailChange = useCallback((index, field, value) => {
    setDetails((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      // Clear payheadIdOf if switching back to Amount
      if (field === 'AmtOrPer' && value === 'nw') {
        updated[index].payheadIdOf = ''
      }
      return updated
    })
    setDetailErrors((prev) => {
      const updated = [...prev]
      if (updated[index]) updated[index] = { ...updated[index], [field]: '' }
      return updated
    })
  }, [])

  const addDetailRow = useCallback(
    () => setDetails((prev) => [...prev, { ...defaultDetail }]),
    []
  )

  const removeDetailRow = useCallback((index) => {
    setDetails((prev) => prev.filter((_, i) => i !== index))
    setDetailErrors((prev) => prev.filter((_, i) => i !== index))
  }, [])

  /* ── Validation ── */
  const validate = useCallback(() => {
    const e = {}
    const de = details.map(() => ({}))
    let valid = true

    if (!formData.employeeId) {
      e.employeeId = 'Employee is required'
      valid = false
    }
    if (!formData.date) {
      e.date = 'Date is required'
      valid = false
    }

    details.forEach((row, i) => {
      if (!row.payheadId) {
        de[i].payheadId = 'Pay Head required'
        valid = false
      }
      if (!row.amount || Number(row.amount) <= 0) {
        de[i].amount = 'Amount required'
        valid = false
      }
      if (row.AmtOrPer === 'p' && !row.payheadIdOf) {
        de[i].payheadIdOf = 'Reference Pay Head required'
        valid = false
      }
    })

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
      setDetails([{ ...defaultDetail }])
      setErrors({})
      setDetailErrors([])
      setSelectedEmployeeProfile(null)
    }
  }, [isEditMode, fetchEditData])

  /* ── Save ── */
  const handleSave = useCallback(async () => {
    if (!validate()) return
    setLoading(true)
    try {
      const payload = {
        employeeId: Number(formData.employeeId),
        date: formData.date,
        branchId: BRANCH_ID,
        details: details.map((d) => ({
          payheadId: Number(d.payheadId),
          AmtOrPer: d.AmtOrPer,
          amount: parseFloat(d.amount) || 0,
          payheadIdOf: d.payheadIdOf ? Number(d.payheadIdOf) : null,
        })),
        ...(isEditMode
          ? { ModifiedUser: String(userData?.id || 'admin') }
          : { CreatedUser: String(userData?.id || 'admin') }),
      }

      if (isEditMode) {
        await axiosInstance.post(`/update-salarysettings/${id}`, payload)
        showToast.success('Updated successfully')
        navigate('/payroll/salary-settings')
      } else {
        await axiosInstance.post('/save-salarysettingsanddetaiils', payload)
        showToast.success('Saved successfully')
        handleReset()
      }
    } catch (err) {
      console.error('Save failed:', err)
      setErrors((prev) => ({
        ...prev,
        submit: err?.response?.data?.message || 'Save failed.',
      }))
    } finally {
      setLoading(false)
    }
  }, [validate, formData, details, isEditMode, id, userData, navigate, handleReset])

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
        <Navbar menus={menus} pageTitle={t('apps.payroll')} subTitle="Salary Settings" actionButtons={[]} />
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
      {/* Employee Modal */}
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
        pageTitle={t('apps.payroll') || 'Payroll'}
        subTitle={isEditMode ? 'Salary Settings - Edit' : 'Salary Settings'}
        actionButtons={[
          {
            label: 'Cancel',
            onClick: () => navigate('/payroll/salary-settings'),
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
            label: loading ? (isEditMode ? 'Updating...' : 'Saving...') : isEditMode ? 'Update' : 'Save',
            onClick: handleSave,
            disabled: loading || (isEditMode ? !canEdit : !canAdd),
            variant: 'primary',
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

      {/* Body */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3">
        {/* LEFT: Form */}
        <div className="flex-1 overflow-y-auto space-y-3">
          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{errors.submit}</p>
            </div>
          )}

          {/* Header */}
          <div className="bg-white shadow-sm border border-gray-200 rounded p-4">
            <div className="grid grid-cols-4 gap-x-4 gap-y-3">
              {/* Employee — browse */}
              <div className="col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employee <span className="text-red-500">*</span>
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

              <TextInput
                label="Date"
                type="date"
                value={formData.date}
                onChange={(e) => handleChange('date', e.target.value)}
                required
                error={errors.date}
                size="sm"
              />
            </div>
          </div>

          {/* Pay Head Details */}
          <div className="bg-white shadow-sm border border-gray-200 rounded p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700">Pay Head Details</h3>
              <button
                type="button"
                onClick={addDetailRow}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
              >
                <FaPlus size={10} /> Add Row
              </button>
            </div>

            <div
              className="grid bg-gray-50 border border-gray-200 rounded-t"
              style={{ gridTemplateColumns: '60px 1fr 130px 140px 1fr 60px' }}
            >
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Sl No</div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">
                Pay Head <span className="text-red-500">*</span>
              </div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">Type</div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">
                Amount / % <span className="text-red-500">*</span>
              </div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 border-r border-gray-200">
                Of Pay Head
              </div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-600 text-center">Action</div>
            </div>

            {details.map((row, index) => (
              <div
                key={index}
                className="grid border-b border-l border-r border-gray-200 hover:bg-gray-50"
                style={{
                  gridTemplateColumns: '60px 1fr 130px 140px 1fr 60px',
                  position: 'relative',
                  zIndex: details.length - index + 1,
                }}
              >
                <div className="px-3 py-1.5 text-center text-xs text-gray-500 border-r border-gray-200 flex items-center justify-center">
                  {index + 1}
                </div>

                <div className="px-2 py-1 border-r border-gray-200" style={{ position: 'relative', zIndex: 100 }}>
                  <Dropdown
                    options={payheadOptions}
                    value={row.payheadId}
                    onChange={(val) => handleDetailChange(index, 'payheadId', val)}
                    placeholder={payheadLoading ? 'Loading...' : 'Select Pay Head'}
                    searchable
                    disabled={payheadLoading}
                    size="sm"
                    error={detailErrors[index]?.payheadId}
                  />
                </div>

                <div className="px-2 py-1 border-r border-gray-200">
                  <Dropdown
                    options={amtOrPerOptions}
                    value={row.AmtOrPer}
                    onChange={(val) => handleDetailChange(index, 'AmtOrPer', val)}
                    placeholder="Type"
                    size="sm"
                  />
                </div>

                <div className="px-2 py-1 border-r border-gray-200 flex flex-col justify-center">
                  <input
                    type="number"
                    value={row.amount}
                    onChange={(e) => handleDetailChange(index, 'amount', e.target.value)}
                    placeholder={row.AmtOrPer === 'p' ? '%' : '0.00'}
                    className={`w-full px-2 py-1.5 text-sm border rounded focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                      detailErrors[index]?.amount ? 'border-red-400' : 'border-gray-300'
                    }`}
                  />
                  {detailErrors[index]?.amount && (
                    <p className="text-xs text-red-500 mt-0.5">{detailErrors[index].amount}</p>
                  )}
                </div>

                <div className="px-2 py-1 border-r border-gray-200">
                  <Dropdown
                    options={payheadOptions}
                    value={row.payheadIdOf}
                    onChange={(val) => handleDetailChange(index, 'payheadIdOf', val)}
                    placeholder={row.AmtOrPer === 'p' ? 'Select Pay Head' : 'N/A'}
                    searchable
                    disabled={row.AmtOrPer !== 'p' || payheadLoading}
                    size="sm"
                    error={detailErrors[index]?.payheadIdOf}
                  />
                </div>

                <div className="px-2 py-1 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => removeDetailRow(index)}
                    disabled={details.length === 1}
                    className="p-1.5 text-red-500 hover:text-red-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                  >
                    <FaTrash size={13} />
                  </button>
                </div>
              </div>
            ))}

            <div className="mt-3 flex justify-end gap-8 text-sm font-medium text-gray-700 border-t border-gray-200 pt-3">
              <span>
                Total Amount:{' '}
                <span className="text-green-600">
                  {details
                    .filter((r) => r.AmtOrPer === 'nw')
                    .reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0)
                    .toFixed(2)}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Employee Profile */}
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
              <div className="flex gap-2">
                <div className="flex-1 space-y-2">
                  <ProfileField
                    label="Name"
                    value={selectedEmployeeProfile.employeeName || selectedEmployeeProfile.name}
                  />
                  <ProfileField
                    label="Designation"
                    value={
                      selectedEmployeeProfile.designationName ||
                      selectedEmployeeProfile.designationId ||
                      selectedEmployeeProfile.designation
                    }
                  />
                  <ProfileField
                    label="Category"
                    value={
                      selectedEmployeeProfile.EmployeeCategory ||
                      selectedEmployeeProfile.employeeCategory
                    }
                  />
                </div>
                <div className="w-24 flex-shrink-0">
                  <p className="text-xs text-gray-500 mb-0.5">Photo</p>
                  <div className="border border-gray-200 rounded w-24 h-24 flex items-center justify-center bg-gray-50 overflow-hidden">
                    {(() => {
                      const photoRaw =
                        selectedEmployeeProfile.empPhoto ||
                        selectedEmployeeProfile.photo ||
                        selectedEmployeeProfile.Photo ||
                        selectedEmployeeProfile.photoUrl ||
                        selectedEmployeeProfile.photo_url ||
                        null
                      const resolvedPhoto = photoRaw
                        ? photoRaw.startsWith('http') || photoRaw.startsWith('blob')
                          ? photoRaw
                          : `${axiosInstance.defaults.baseURL?.replace(/\/$/, '')}/storage/${photoRaw.replace(/^\//, '')}`
                        : null
                      return resolvedPhoto ? (
                        <img src={resolvedPhoto} alt="Employee" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-3xl font-bold text-blue-300">
                          {(selectedEmployeeProfile.employeeName ||
                            selectedEmployeeProfile.name ||
                            '?')[0].toUpperCase()}
                        </span>
                      )
                    })()}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap -mx-1 gap-y-2">
                <ProfileField
                  label="Employee Code"
                  value={selectedEmployeeProfile.employeeCode || selectedEmployeeProfile.code}
                  half
                />
                <ProfileField
                  label="Mobile"
                  value={selectedEmployeeProfile.mobileNo || selectedEmployeeProfile.mobile}
                  half
                />
                <ProfileField label="Email" value={selectedEmployeeProfile.email} half />
                <ProfileField
                  label="Join Date"
                  value={
                    selectedEmployeeProfile.joiningDate
                      ? new Date(selectedEmployeeProfile.joiningDate).toLocaleDateString()
                      : null
                  }
                  half
                />
                <ProfileField label="Gender" value={selectedEmployeeProfile.gender} half />
                <ProfileField label="Blood Group" value={selectedEmployeeProfile.bloodGroup} half />
                <ProfileField
                  label="Status"
                  value={
                    selectedEmployeeProfile.active !== undefined
                      ? selectedEmployeeProfile.active
                        ? 'Active'
                        : 'Inactive'
                      : null
                  }
                  half
                />
                <ProfileField
                  label="Phone"
                  value={selectedEmployeeProfile.phoneNo || selectedEmployeeProfile.phone}
                  half
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default SalarySettingsForm