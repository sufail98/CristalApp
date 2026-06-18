import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import { FaSave, FaTimes } from 'react-icons/fa'
import StudentSelectionModal from '../../Admission/Registration/StudentPermission/StudentSelectionModal'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import FeeSettingRightPanel from './Feesettingrightpanel'

const BASE_ROUTE  = '/fees/master/individual-fee-settings'

const initialForm = {
  accyear:    '',
  date:       '',
  admno:      '',
  feeMonthId: '',
  ledgerId:   '',
  narration:  '',
  amount:     '',
  taxtype:    '',   
  taxId:      '',
  status:     true,
}

const FeeSettingStudentForm = () => {
  const params   = useParams()
  const navigate = useNavigate()
  const location = useLocation()

   const recordId =
    params.recordId ||
    params.id       ||
    location.state?.recordData?.StudentFeeSettingId ||
    location.state?.recordData?.studentFeeSettingId ||
    null

    const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('individualfeesettings')

    const userId = useSelector((state) => state.auth.userData?.id);
    const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  const stateData  = location.state || {}
  const feesApp    = apps.find((app) => app.url === '/fees')
  const menus      = stateData.menus || feesApp?.menus || []
  const recordData = stateData.recordData || null
  const appMenus   = menus

  const isEditMode = !!(recordId && recordId !== 'undefined')
  const isViewMode = location.pathname?.includes('/view/')

  if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) return <NoAccess message={message.view} />

if (!isEditMode && !canAdd) return <NoAccess message={message.add} />

if (isEditMode && !canEdit) return <NoAccess message={message.edit} />
  const pageTitle  = isViewMode
    ? 'View Individual Fee Setting'
    : isEditMode
    ? 'Edit Individual Fee Setting'
    : 'Add Individual Fee Setting'

  const [form, setForm]         = useState(initialForm)
  const [errors, setErrors]     = useState({})
  const [loading, setLoading]   = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)
  const [studentData, setStudentData] = useState(null)
  const [isLoadingStudent, setIsLoadingStudent] = useState(false)

  const [academicYears, setAcademicYears] = useState([])
  const [feeMonths, setFeeMonths]         = useState([])
  const [ledgers, setLedgers]             = useState([])
  const [taxTypes, setTaxTypes] = useState([])

  const firstFieldRef = useRef(null)
const isSavingRef   = useRef(false)

  /* ================= MAP API → STATE ================= */

  const mapToState = (data) => {
    const rawDate = data.Date || data.date || ''
    setForm({
      accyear:    data.AccYear    || data.accyear    || '',
      date:       rawDate ? rawDate.split('T')[0] : '',
      admno:      data.Admno      || data.admno      || '',
      feeMonthId: data.FeeMonthId || data.feeMonthId || '',
      ledgerId:   data.LedgerId   || data.ledgerId   || '',
      narration:  data.Narration  || data.narration  || '',
      amount:     data.Amount     ?? data.amount     ?? '',
       taxtype:    data.taxtype    || data.TaxType    || '',   
    taxId:      data.taxId      || data.TaxId      || '',
      status:
        data.Status === true || data.status === true ||
        data.Status === 1    || data.status === 1,
    })
  }
const ledgerOptions = ledgers.map((l) => {
  const id = l.ledgerId || l.LedgerId || l.id
  const name = l.ledgerName || l.LedgerName || ''
  const code = l.ledgerCode || l.LedgerCode || ''

  return {
    value: id,
    label: code ? `${code} - ${name}` : name,
  }
})

  /* ================= FETCH DROPDOWNS ================= */

  const fetchAcademicYears = async () => {
  try {
    const res = await axiosInstance.post(`/accyears`, { branchId: branchId, userId: null })
    const years = Array.isArray(res?.data?.data || res?.data)
      ? (res?.data?.data || res?.data) : []
    setAcademicYears(years)
    if (!isEditMode && !recordData) {
      const active = years.find((y) => y.status === true) || years[0]
      if (active) setForm((prev) => ({ ...prev, accyear: active.AccYear }))
    }
  } catch (err) {
    console.error('Fetch academic years failed:', err)
  }
}

const fetchTaxTypes = async () => {
  try {
    const res = await axiosInstance.post('/tax-masters', {
          branchId: branchId,
          userId: null,
        })
    const data = res?.data?.data || res?.data || []
    setTaxTypes(Array.isArray(data) ? data : [])
  } catch (err) {
    console.error('Fetch tax types failed:', err)
  }
}

  /**
   * Fee Months — GET /feemonths/{branchId}
   * Confirmed from FeeMonth.jsx: display field is `FeeMonth`, id is `FeeMonthId`
   */
  const fetchFeeMonths = async () => {
  try {
    const res = await axiosInstance.post(`/feemonths`, { branchId: branchId, userId: null , busMonth: ["Individual Month"]})
    const data = res?.data?.data || res?.data || []
    setFeeMonths(Array.isArray(data) ? data : [])
  } catch (err) {
    console.error('Fetch fee months failed:', err)
  }
}

  /**
   * Ledgers — POST /account-ledgers (same endpoint as AccountLedger.jsx)
   * Response fields: ledgerId, ledgerName, ledgerCode
   */
  const fetchLedgers = async () => {
    try {
      const res  = await axiosInstance.post('/bank-account-ledgers', {
        branchId: branchId,
        group_ids: [49], // Fee Collection groupId
      })
      console.log(res.data);
      
      const data = res?.data?.data || res?.data || []
      setLedgers(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch ledgers failed:', err)
    }
  }

  /* ================= FETCH RECORD ================= */

  const fetchRecord = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/get-byid-feesettingstudent/${recordId}`)
      const data = res?.data?.data || res?.data
      if (data) mapToState(data)
    } catch (err) {
      console.error('Fetch fee setting ERROR:', err)
      showToast.error('Failed to load fee setting')
      navigate(BASE_ROUTE)
    } finally {
      setLoading(false)
    }
  }

  /* ================= EFFECTS ================= */

  useEffect(() => {
    fetchAcademicYears()
    fetchFeeMonths()
    fetchLedgers()
    fetchTaxTypes() 
    if (isEditMode && recordId) {
      if (recordData) {
        mapToState(recordData) // use data already passed from list page
      } else {
        fetchRecord()          // only hit API if navigated directly via URL (no nav state)
      }
    } else if (!isEditMode && !recordData) {
      const today = new Date().toISOString().split('T')[0]
      setForm((prev) => ({ ...prev, date: today }))
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [recordId, isEditMode])

  /* ================= KEYBOARD SHORTCUT ================= */

 useEffect(() => {
    isSavingRef.current = isSaving
  }, [isSaving])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (!isViewMode && !isSavingRef.current) handleSave()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [form, isViewMode])

  /* ================= HANDLERS ================= */

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  /* ================= FETCH STUDENT BY ADMNO ================= */
  const fetchStudentByAdmno = async (admno) => {
  setIsLoadingStudent(true)
  try {
    const res = await axiosInstance.post(`student-profile`, {
      acc_year: form.accyear || '',
      adm_no:   admno,
    })
    const responseData = res.data
const arr = responseData?.data
  ? responseData.data                          // { data: [...] } shape
  : Array.isArray(responseData)
  ? responseData                               // [...] shape (interceptor already unwrapped)
  : []
if (arr.length > 0) {
  setStudentData(arr[0])
} else {
  showToast.error('Student not found')
  setStudentData(null)
}
  } catch (err) {
    console.error('Fetch student details failed:', err)
    showToast.error('Failed to load student details')
    setStudentData(null)
  } finally {
    setIsLoadingStudent(false)
  }
}

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    let valid = true

    if (!form.accyear?.trim())  { newErrors.accyear    = 'Academic Year is required'; valid = false }
    if (!form.date?.trim())     { newErrors.date       = 'Date is required';           valid = false }
    if (!form.admno?.trim())    { newErrors.admno      = 'Admission No is required';   valid = false }
    if (!form.feeMonthId)       { newErrors.feeMonthId = 'Fee Month is required';      valid = false }
    if (!form.ledgerId)         { newErrors.ledgerId   = 'Ledger is required';         valid = false }
    if (!form.taxtype)               { newErrors.taxtype = 'Tax Type is required'; valid = false }
if (!form.taxId && form.taxId !== 0) { newErrors.taxId = 'Tax is required';  valid = false }
    if (form.amount === '' || form.amount === null || form.amount === undefined) {
      newErrors.amount = 'Amount is required'; valid = false
    } else if (isNaN(Number(form.amount)) || Number(form.amount) < 0) {
      newErrors.amount = 'Enter a valid amount'; valid = false
    }

    setErrors(newErrors)
    return valid
  }

  /* ================= SAVE ================= */

   const handleSave = async () => {
    if (isSavingRef.current || isViewMode) return
    if (!validateForm()) {
      showToast.error('Please fill all required fields')
      return
    }

    try {
      setIsSaving(true)
      isSavingRef.current = true
      const payload = {
        AccYear:    form.accyear.trim(),
        Date:       form.date,
        Admno:      form.admno.trim(),
        FeeMonthId: Number(form.feeMonthId),
        LedgerId:   form.ledgerId,
        Narration:  form.narration.trim() || null,
        Amount:     parseFloat(form.amount),
        Status:     form.status,
        branchId:   branchId,
        taxtype:    form.taxtype,    
  taxId:      Number(form.taxId),
      }

      if (isEditMode) {
        payload.ModifiedUser = String(userId || 'admin')
        await axiosInstance.post(`/update-feesettingstudent/${recordId}`, payload)
      } else {
        payload.CreatedUser = String(userId || 'admin')
        await axiosInstance.post('/save-feesettingstudent', payload)
      }

      showToast.success(
        isEditMode ? 'Fee setting updated successfully' : 'Fee setting added successfully'
      )
      navigate(BASE_ROUTE, { state: { menus: appMenus } })
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(err?.response?.data?.message || 'Save failed')
     } finally {
      setIsSaving(false)
      isSavingRef.current = false
    }
  }

  /* ================= RENDER ================= */

  return (
    <div className="flex flex-col h-screen overflow-visible">

      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          setForm((prev) => ({ ...prev, admno }))
          setIsStudentModalOpen(false)
          setErrors((prev) => ({ ...prev, admno: '' }))
          fetchStudentByAdmno(admno)
        }}
        branchId={branchId}
      />

      <Navbar
        menus={appMenus}
        pageTitle="Fees"
        subTitle={pageTitle}
        actionButtons={[
          {
            label: 'Close',
            onClick: () => navigate(BASE_ROUTE, { state: { menus: appMenus } }),
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...(!isViewMode
  ? [
      {
        label: isSaving
          ? isEditMode ? 'Updating...' : 'Saving...'
          : isEditMode ? 'Update' : 'Save',
        onClick: handleSave,
        icon: <FaSave size={14} />,
        disabled: isSaving || loading || (isEditMode ? !canEdit : !canAdd),
      },
    ]
  : []),
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-3 flex-1 overflow-hidden">
          {/* Left Panel - 60% */}
          <div className="lg:col-span-6 flex flex-col bg-white rounded shadow-sm overflow-hidden">
            {loading ? (
              <div className="flex-1 flex justify-center items-center">
                <span className="text-sm text-gray-500">Loading...</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <div className="max-w-3xl space-y-3">

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Acc Year <span className="text-red-500">*</span></label>
  <div className="w-1/2">
    <select name="accyear" value={form.accyear} onChange={handleChange} disabled={true} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.accyear ? 'border-red-400' : 'border-gray-300'}`}>
      <option value="">Select Academic Year</option>
      {academicYears.map((yr) => (<option key={yr.AccYear} value={yr.AccYear}>{yr.AccYear}</option>))}
    </select>
  </div>
</div>
  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Date <span className="text-red-500">*</span></label>
  <div className="w-1/2">
    <input type="date" name="date" value={form.date} onChange={handleChange} disabled={isViewMode || loading} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.date ? 'border-red-400' : 'border-gray-300'}`} />
  </div>
</div>
 <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Admission No <span className="text-red-500">*</span></label>
  <div className="w-1/2 flex gap-1">
    <TextInput ref={firstFieldRef} name="admno" value={form.admno} onChange={handleChange} onBlur={(e) => { const val = e.target.value.trim(); if (val) fetchStudentByAdmno(val) }} placeholder="e.g. ADM001" error={errors.admno} disabled={isViewMode || loading} className="flex-1" style={{ color: '#1e3a5f',fontSize: '22px', fontWeight: 'bold' }} />
    {!isViewMode && (
      <button type="button" onClick={() => setIsStudentModalOpen(true)} disabled={loading} className="px-2.5 py-1.5 text-xs rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-600 disabled:opacity-50 transition shrink-0" title="Browse students">🔍</button>
    )}
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Fee Month <span className="text-red-500">*</span></label>
  <div className="w-3/4">
    <select name="feeMonthId" value={form.feeMonthId} onChange={handleChange} disabled={isViewMode || loading} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.feeMonthId ? 'border-red-400' : 'border-gray-300'}`}>
      <option value="">Select Fee Month</option>
      {feeMonths.map((m) => { const id = m.FeeMonthId || m.feeMonthId || m.id; const name = m.FeeMonth || m.feeMonth || m.MonthName || ''; return <option key={id} value={id}>{name}</option> })}
    </select>
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Fee Head <span className="text-red-500">*</span></label>
  <div className="w-3/4">
    <select name="ledgerId" value={form.ledgerId} onChange={handleChange} disabled={isViewMode || loading} className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.ledgerId ? 'border-red-400' : 'border-gray-300'}`}>
      <option value="">Select Ledger</option>
      {ledgers.map((l) => { const id = l.ledgerId || l.LedgerId || l.id; const name = l.ledgerName || l.LedgerName || ''; const code = l.ledgerCode || l.LedgerCode || ''; return <option key={id} value={id}>{code ? `${code} — ${name}` : name}</option> })}
    </select>
  </div>
</div>

 <div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Amount <span className="text-red-500">*</span></label>
  <div className="w-1/2">
    <input type="number" name="amount" value={form.amount} onChange={handleChange} placeholder="e.g. 5000.00" disabled={isViewMode || loading} min="0" step="0.01" style={{ color: '#ef4444', fontSize: '30px', fontWeight: 'bold', paddingLeft: '12px' }} className={`w-full border rounded px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.amount ? 'border-red-400' : 'border-gray-300'}`} />
  </div>
</div>

{/* Tax Type */}
<div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
    Tax Type <span className="text-red-500">*</span>
  </label>
  <div className="w-3/4">
    <select
      name="taxtype"
      value={form.taxtype}
      onChange={handleChange}
      disabled={isViewMode || loading}
      className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.taxtype ? 'border-red-400' : 'border-gray-300'}`}
    >
      <option value="">Select Tax Type</option>
      <option value="a">Included</option>
      <option value="b">Excluded</option>
    </select>
    {errors.taxtype && <p className="text-red-500 text-xs mt-1">{errors.taxtype}</p>}
  </div>
</div>

{/* Tax ID */}
<div className="grid grid-cols-[150px_1fr] items-center gap-0">
  <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>
    Tax <span className="text-red-500">*</span>
  </label>
  <div className="w-3/4">
    <select
      name="taxId"
      value={form.taxId}
      onChange={handleChange}
      disabled={isViewMode || loading}
      className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 ${errors.taxId ? 'border-red-400' : 'border-gray-300'}`}
    >
      <option value="">Select Tax</option>
      {taxTypes.map((t) => {
        const id   = t.id || t.taxId
        const name = t.taxName || ''
        const rate = t.rate ? ` (${t.rate}%)` : ''
        return <option key={id} value={id}>{name}{rate}</option>
      })}
    </select>
    {errors.taxId && <p className="text-red-500 text-xs mt-1">{errors.taxId}</p>}
  </div>
</div>

  <div className="grid grid-cols-[150px_1fr] items-start gap-0">
  <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>Narration</label>
  <div className="w-3/4">
    <textarea name="narration" value={form.narration} onChange={handleChange} placeholder="e.g. Monthly fee collection" disabled={isViewMode || loading} rows={3} className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 border-gray-300 resize-none" />
  </div>
</div>

  {/* <div className="grid grid-cols-[150px_1fr] items-center gap-0">
    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Status</label>
    <label className="flex items-center gap-2 cursor-pointer w-fit">
      <input type="checkbox" name="status" checked={form.status} onChange={handleChange} disabled={isViewMode || loading} className="w-4 h-4 accent-blue-600 cursor-pointer disabled:cursor-not-allowed" />
      <span className="text-sm text-gray-700 font-medium select-none">Active</span>
    </label>
  </div> */}

</div>
              </div>
            )}
          </div>

          {/* Right Panel - 40% */}
          <div className="lg:col-span-4">
            <FeeSettingRightPanel studentData={studentData} isLoadingStudent={isLoadingStudent} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default FeeSettingStudentForm