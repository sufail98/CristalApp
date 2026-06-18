import React, { useEffect, useRef, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const MONTH_LABELS = [
  'January', 'February', 'March', 'April',
  'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December',
]

/* ─────────────────────────────────────────────
   MonthYearPicker
   Renders a button that opens a popover with
   ← Year → navigation and a 3×4 month grid.
   Props:
     month  : number | '' (1-based)
     year   : number | ''
     onChange(month, year) : callback
     disabled : bool
───────────────────────────────────────────── */
const MonthYearPicker = ({ month, year, onChange, disabled }) => {
  const currentYear = new Date().getFullYear()
  const [open, setOpen] = useState(false)
  const [pickerYear, setPickerYear] = useState(year || currentYear)
  const ref = useRef(null)

  // Sync internal year when prop changes externally
  useEffect(() => {
    if (year) setPickerYear(year)
  }, [year])

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const label =
    month && year
      ? `${MONTH_LABELS[month - 1]} ${year}`
      : month
      ? MONTH_LABELS[month - 1]
      : year
      ? String(year)
      : '-- Select --'

  const handleMonthClick = (m) => {
    onChange(m, pickerYear)
    setOpen(false)
  }

  const handleClear = (e) => {
    e.stopPropagation()
    onChange('', '')
  }

  return (
    <div className="relative" ref={ref}>
      {/* Label */}
      <label className="block text-xs font-medium text-gray-600 mb-1">
        Month &amp; Year
      </label>

      {/* Trigger button */}
      <button
        type="button"
        onClick={() => !disabled && setOpen((p) => !p)}
        disabled={disabled}
        className={`
          w-full flex items-center justify-between gap-1
          px-2.5 py-1.5 text-xs rounded border bg-white
          transition-colors
          ${disabled
            ? 'opacity-50 cursor-not-allowed border-gray-200 text-gray-400'
            : 'border-gray-300 hover:border-blue-400 text-gray-700 cursor-pointer'}
          ${open ? 'border-blue-500 ring-1 ring-blue-200' : ''}
        `}
      >
        <span className="flex items-center gap-1.5 truncate">
          {/* Calendar icon */}
          <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className={month || year ? 'text-gray-800' : 'text-gray-400'}>
            {label}
          </span>
        </span>

        {/* Clear × or chevron */}
        {(month || year) && !disabled ? (
          <span
            role="button"
            tabIndex={0}
            onClick={handleClear}
            onKeyDown={(e) => e.key === 'Enter' && handleClear(e)}
            className="text-gray-400 hover:text-red-500 transition-colors shrink-0"
            title="Clear"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </span>
        ) : (
          <svg
            className={`w-3 h-3 shrink-0 transition-transform ${open ? 'rotate-180' : ''} text-gray-400`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>

      {/* Popover */}
      {open && (
        <div className="absolute z-50 top-full mt-1 left-0 w-56 bg-white border border-gray-200 rounded-lg shadow-lg p-3">

          {/* ── Year navigation ── */}
          <div className="flex items-center justify-between mb-2.5">
            <button
              type="button"
              onClick={() => setPickerYear((y) => y - 1)}
              className="p-1 rounded hover:bg-gray-100 text-gray-600 transition-colors"
              title="Previous year"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <span className="text-sm font-semibold text-gray-800">{pickerYear}</span>

            <button
              type="button"
              onClick={() => setPickerYear((y) => y + 1)}
              className="p-1 rounded hover:bg-gray-100 text-gray-600 transition-colors"
              title="Next year"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* ── Month grid (3 × 4) ── */}
          <div className="grid grid-cols-3 gap-1">
            {MONTH_LABELS.map((name, idx) => {
              const m = idx + 1
              const isSelected = m === month && pickerYear === year
              const isCurrentMonth =
                m === new Date().getMonth() + 1 && pickerYear === currentYear

              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleMonthClick(m)}
                  className={`
                    py-1.5 text-xs rounded font-medium transition-colors
                    ${isSelected
                      ? 'bg-blue-600 text-white shadow-sm'
                      : isCurrentMonth
                      ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                      : 'text-gray-700 hover:bg-gray-100'}
                  `}
                >
                  {name.slice(0, 3)}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────────────────────────
   Main Filter Component
───────────────────────────────────────────── */
const MonthlyAttendanceReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
  standardList = [],
  isAdmin = false,
}) => {
 const [accYearOptions, setAccYearOptions] = useState([])
  const [dropdownLoading, setDropdownLoading] = useState(false)

  /* ── Fetch dropdown data ── */
  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
  try {
    setDropdownLoading(true)
    const res = await axiosInstance.post('/accyears', { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] }))
    const d = res?.data?.data || res?.data || []
    const years = Array.isArray(d) ? d : []

    setAccYearOptions([
      ...(isAdmin ? [{ value: '', label: '-- All --' }] : []),
      ...years.map((item) => ({
        value: item.AccYear || item.AccYearId,
        label: item.AccYear || item.name,
      })),
    ])

    const activeYear = years.find(
      (y) => y.IsActive === true || y.IsActive === 1 ||
             y.isActive === true || y.isActive === 1 ||
             y.status === true || y.status === 1
    )
    if (activeYear) {
      onFilterChange('accYear', activeYear.AccYear || activeYear.AccYearId)
    }
  } catch (err) {
    console.error('Error loading acc years:', err)
    showToast.error('Failed to load academic years')
  } finally {
    setDropdownLoading(false)
  }
}

const classOptions = [
  ...(isAdmin ? [{ value: '', label: '-- All --' }] : []),
  ...standardList.map((std) => ({
    value: String(std.StandardId),
    label: std.Standard,
  })),
]

const divisionOptions = (() => {
  if (!filters.standardId) {
    if (!isAdmin) return []
    const all = standardList.flatMap((std) =>
      (std.Division || []).map((d) => ({
        value: String(d.DivisionId),
        label: d.Division,
      }))
    )
    const seen = new Set()
    return [
      { value: '', label: '-- All --' },
      ...all.filter((d) => {
        if (seen.has(d.value)) return false
        seen.add(d.value)
        return true
      }),
    ]
  }
  const matched = standardList.find(
    (std) => String(std.StandardId) === String(filters.standardId)
  )
  if (!matched) return isAdmin ? [{ value: '', label: '-- All --' }] : []
  return [
    ...(isAdmin ? [{ value: '', label: '-- All --' }] : []),
    ...(matched.Division || []).map((d) => ({
      value: String(d.DivisionId),
      label: d.Division,
    })),
  ]
})()

  const isLoading = dropdownLoading || parentLoading

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
      <div className="space-y-3">

        {/* ── Filter Grid ──
            Mobile  : 2 columns
            Desktop : 5 columns
        */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-2">

          {/* Month & Year Picker */}
          <div className="col-span-1">
            <MonthYearPicker
              month={filters.month}
              year={filters.year}
              onChange={(m, y) => {
                onFilterChange('month', m)
                onFilterChange('year', y)
              }}
              disabled={isLoading}
            />
          </div>

          {/* Acc Year */}
          <div className="col-span-1">
            <Dropdown
              label="Acc Year"
              value={filters.accYear}
              onChange={(val) => onFilterChange('accYear', val)}
              options={accYearOptions}
              placeholder={isAdmin ? "-- All --" : "Select Year"}
              disabled={isLoading}
            />
          </div>

          {/* Class */}
          <div className="col-span-1">
            <Dropdown
              label="Class"
              value={filters.standardId}
              onChange={(val) => {
                onFilterChange('standardId', val)
                onFilterChange('divisionId', '')
              }}
              options={classOptions}
             placeholder={isAdmin ? "-- All --" : "Select Class"}
  disabled={isLoading || standardList.length === 0}
            />
          </div>

          {/* Division */}
          <div className="col-span-1">
            <Dropdown
              label="Division"
              value={filters.divisionId}
              onChange={(val) => onFilterChange('divisionId', val)}
              options={divisionOptions}
               placeholder={isAdmin ? "-- All --" : "Select Division"}
  disabled={isLoading || (!isAdmin && !filters.standardId)}
            />
          </div>

          {/* Action Buttons */}
          <div className="col-span-2 lg:col-span-1 flex items-end gap-2">
            <button
              onClick={onSearch}
              disabled={isLoading}
              className="flex-1 px-3 py-2 sm:py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {parentLoading ? (
                <>
                  <SpinnerIcon />
                  Loading...
                </>
              ) : (
                <>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Search
                </>
              )}
            </button>

            <button
              onClick={onClearFilters}
              disabled={isLoading}
              className="flex-1 px-3 py-2 sm:py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>

        {/* ── Footer: record count + loading indicator ── */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
            {/* <div className="text-xs text-gray-600">
              Showing <span className="font-semibold">{recordCount}</span> record
              {recordCount !== 1 ? 's' : ''}
            </div> */}

          {parentLoading && (
            <span className="text-xs text-blue-600 flex items-center gap-1">
              <SpinnerIcon />
              Loading...
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default MonthlyAttendanceReportFilter