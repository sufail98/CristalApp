import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const AttendanceReportFilter = ({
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

  /* ── Only fetch AccYear now (standards/divisions come from Redux) ── */
  useEffect(() => {
    fetchAccYears()
  }, [])

  const fetchAccYears = async () => {
    try {
      setDropdownLoading(true)
      const res = await axiosInstance.post('/accyears', {
        branchId: BRANCH_ID,
        userId: null,
      })
      const d = res?.data?.data || res?.data || []
      const years = Array.isArray(d) ? d : []

     setAccYearOptions([
  ...(isAdmin ? [{ value: '', label: '-- All --' }] : []),
  ...years.map((item) => ({
    value: item.AccYear || item.AccYearId,
    label: item.AccYear || item.name,
  })),
])

      // Auto-select the active year
      const activeYear = years.find((item) => item.status === true)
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

  /* ── Build class options from Redux standardList ── */
 const classOptions = [
  ...(isAdmin ? [{ value: '', label: '-- All --' }] : []),
  ...standardList.map((std) => ({
    value: String(std.StandardId),
    label: std.Standard,
  })),
]

  /* ── Derive division options based on selected standard ── */
  const divisionOptions = (() => {
  if (!filters.standardId) {
    if (!isAdmin) return []   // non-admin must pick a class first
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

  /* ── When standard changes, reset division ── */
  const handleClassChange = (val) => {
    onFilterChange('standardId', val)
    onFilterChange('divisionId', '') // reset division
  }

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
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-2">

          {/* Date */}
          <div className="col-span-1">
            <TextInput
              label="Date"
              type="date"
              value={filters.date}
              onChange={(e) => onFilterChange('date', e.target.value)}
              size="sm"
            />
          </div>

          {/* Acc Year */}
          <div className="col-span-1">
            <Dropdown
              label="Acc Year"
              value={filters.accYear}
              onChange={(val) => onFilterChange('accYear', val)}
              options={accYearOptions}
              placeholder="-- All --"
              disabled={isLoading}
            />
          </div>

          {/* Class — from Redux tutorshipclass */}
          <div className="col-span-1">
            <Dropdown
              label="Class"
              value={filters.standardId}
              onChange={handleClassChange}
              options={classOptions}
              placeholder={isAdmin ? "-- All --" : "Select Class"}
              disabled={isLoading || standardList.length === 0}
            />
          </div>

          {/* Division — filtered by selected class */}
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
                <><SpinnerIcon /> Loading...</>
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

        {/* Record count */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
          <div className="text-xs text-gray-600">
            Showing <span className="font-semibold">{recordCount}</span> record
            {recordCount !== 1 ? 's' : ''}
          </div>
          {parentLoading && (
            <span className="text-xs text-blue-600 flex items-center gap-1">
              <SpinnerIcon /> Loading...
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default AttendanceReportFilter