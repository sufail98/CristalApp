import React, { useEffect, useState, useRef, useCallback } from 'react'
import TextInput from '../../../Common/LayOut/Textinput'
import Dropdown from '../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'

const BRANCH_ID = 1
const DEBOUNCE_DELAY = 600

const FeeCollectionFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  viewMode,
  onViewModeChange,
  recordCount,
  loading: parentLoading,
}) => {
  const [accYearOptions, setAccYearOptions] = useState([{ value: '', label: '-- All --' }])
  const [classOptions, setClassOptions]     = useState([{ value: '', label: '-- All --' }])
  const [divisionOptions, setDivisionOptions] = useState([{ value: '', label: '-- All --' }])
  const [cashBankOptions, setCashBankOptions] = useState([{ value: '', label: '-- All --' }])
  const [dropdownLoading, setDropdownLoading] = useState(false)

  /* ---- debounce for text inputs ---- */
  const debounceTimers = useRef({})

  const [localText, setLocalText] = useState({
    admissionNo: filters.admissionNo,
    studentName: filters.studentName,
    receiptNo:   filters.receiptNo,
  })

  // Sync local text when filters reset externally (clear button)
  useEffect(() => {
    setLocalText({
      admissionNo: filters.admissionNo,
      studentName: filters.studentName,
      receiptNo:   filters.receiptNo,
    })
  }, [filters.admissionNo, filters.studentName, filters.receiptNo])

  const handleTextChange = useCallback(
    (fieldName, value) => {
      setLocalText((prev) => ({ ...prev, [fieldName]: value }))
      if (debounceTimers.current[fieldName]) clearTimeout(debounceTimers.current[fieldName])
      debounceTimers.current[fieldName] = setTimeout(() => {
        onFilterChange(fieldName, value)
      }, DEBOUNCE_DELAY)
    },
    [onFilterChange]
  )

  useEffect(() => {
    return () => Object.values(debounceTimers.current).forEach(clearTimeout)
  }, [])

  /* ================= FETCH DROPDOWN DATA ================= */
  useEffect(() => { fetchDropdownData() }, [])

  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)
      const safe = (res) => {
        const d = res?.data?.data || res?.data || []
        return Array.isArray(d) ? d : []
      }

      const [yearRes, stdRes, divRes, ledgerRes] = await Promise.all([
  axiosInstance.post(`/accyears`,   { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/standards`,  { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/divisions`,  { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post('bank-account-ledgers', { group_ids: [5, 8], branchId: BRANCH_ID }).catch(() => ({ data: [] })),
])

      const years = safe(yearRes)
      setAccYearOptions([
        { value: '', label: '-- All --' },
        ...years.map((item) => ({
          value: item.AccYear || item.AccYearId,
          label: item.AccYear || item.name,
        })),
      ])

      const activeYear = years.find((item) => item.status === true)
      if (activeYear) onFilterChange('accYear', activeYear.AccYear || activeYear.AccYearId)

      const standards = safe(stdRes)
      setClassOptions([
        { value: '', label: '-- All --' },
        ...standards.map((item) => ({
          value: item.StandardId || item.id,
          label: item.Standard,
        })),
      ])

      const divisions = safe(divRes)
      setDivisionOptions([
        { value: '', label: '-- All --' },
        ...divisions.map((item) => ({
          value: item.DivisionId || item.id,
          label: item.Division || item.name || item.DivisionId,
        })),
      ])

      const ledgers = safe(ledgerRes)
      setCashBankOptions([
        { value: '', label: '-- All --' },
        ...ledgers.map((item) => ({
          value: item.ledgerId || item.id,
          label: item.ledgerName || item.name,
        })),
      ])
    } catch (err) {
      console.error('Error loading filter dropdowns:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
  }

  const isLoading = dropdownLoading || parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-4 m-2 rounded">
      <div className="space-y-3">

        {/* ── Filter Grid ──────────────────────────────────────────────────────
            Mobile  : 2 columns
            Tablet  : 5 columns
            Desktop : 10 columns  ← unchanged
        ─────────────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 gap-1">

          <Dropdown
            label="Acc Year"
            value={filters.accYear}
            onChange={(val) => onFilterChange('accYear', val)}
            options={accYearOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />
          <Dropdown
            label="Class"
            value={filters.className}
            onChange={(val) => onFilterChange('className', val)}
            options={classOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />
          <Dropdown
            label="Division"
            value={filters.division}
            onChange={(val) => onFilterChange('division', val)}
            options={divisionOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />
          <Dropdown
            label="Cash/Bank"
            value={filters.cashBank}
            onChange={(val) => onFilterChange('cashBank', val)}
            options={cashBankOptions}
            placeholder="-- All --"
            disabled={isLoading}
          />

          <TextInput
            label="Admission No"
            value={localText.admissionNo}
            onChange={(e) => handleTextChange('admissionNo', e.target.value)}
            placeholder="Search..."
            size="sm"
          />
          <TextInput
            label="Student Name"
            value={localText.studentName}
            onChange={(e) => handleTextChange('studentName', e.target.value)}
            placeholder="Search..."
            size="sm"
          />
          <TextInput
            label="Receipt No"
            value={localText.receiptNo}
            onChange={(e) => handleTextChange('receiptNo', e.target.value)}
            placeholder="Search..."
            size="sm"
          />
          <TextInput
            label="From Date"
            type="date"
            value={filters.fromDate}
            onChange={(e) => onFilterChange('fromDate', e.target.value)}
            size="sm"
          />
          <TextInput
            label="To Date"
            type="date"
            value={filters.toDate}
            onChange={(e) => onFilterChange('toDate', e.target.value)}
            size="sm"
          />

          {/* Clear button — spans full width on mobile, single cell on desktop */}
          <div className="flex items-end col-span-2 sm:col-span-1 lg:col-span-1">
            <button
              onClick={onClearFilters}
              disabled={isLoading}
              className="w-full px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800
                         text-xs font-medium rounded transition-colors disabled:opacity-50"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* ── View Mode + Loading ──────────────────────────────────────────────
            Mobile  : stacks label above radio group; spinner inline
            Desktop : single horizontal row  ← unchanged
        ─────────────────────────────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 border-t border-gray-200">
          <label className="text-xs font-semibold text-gray-600 whitespace-nowrap">
            View Mode:
          </label>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {[
              { value: 'condensed',    label: 'Condensed'     },
              { value: 'detailed',     label: 'Detailed'      },
              { value: 'very Detailed',label: 'Very Detailed' },
            ].map((mode) => (
              <label key={mode.value} className="flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  name="viewMode"
                  value={mode.value}
                  checked={viewMode === mode.value}
                  onChange={(e) => onViewModeChange(e.target.value)}
                  className="w-3 h-3"
                  disabled={isLoading}
                />
                <span className="text-xs text-gray-700">{mode.label}</span>
              </label>
            ))}
          </div>

          {parentLoading && (
            <span className="text-xs text-blue-600 flex items-center gap-1">
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle
                  className="opacity-25" cx="12" cy="12" r="10"
                  stroke="currentColor" strokeWidth="4"
                />
                <path
                  className="opacity-75" fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                />
              </svg>
              Loading...
            </span>
          )}
        </div>

      </div>
    </div>
  )
}

export default FeeCollectionFilter