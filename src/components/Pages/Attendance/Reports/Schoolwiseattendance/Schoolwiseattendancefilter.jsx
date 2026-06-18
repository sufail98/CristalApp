import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const SchoolWiseAttendanceFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const [accYearOptions, setAccYearOptions] = useState([{ value: '', label: '-- All --' }])
  const [dropdownLoading, setDropdownLoading] = useState(false)

  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)
     const res = await axiosInstance.post('/accyears', {
  branchId: BRANCH_ID,
  userId: null,
}).catch(() => ({ data: [] }))
      const data = res?.data?.data || res?.data || []
      const years = Array.isArray(data) ? data : []

      setAccYearOptions([
        { value: '', label: '-- All --' },
        ...years.map((item) => ({
          value: item.AccYear || item.AccYearId,
          label: item.AccYear || item.name,
        })),
      ])

      // Auto-select active year
      const activeYear = years.find((item) => item.status === true)
      if (activeYear) {
        onFilterChange('accYear', activeYear.AccYear || activeYear.AccYearId)
      }
    } catch (err) {
      console.error('Error loading filter dropdowns:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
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

        {/* ── Filter Grid: 2 cols mobile → 4 cols desktop ── */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2">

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

          {/* Action Buttons */}
          <div className="col-span-2 lg:col-span-2 flex items-end gap-2">
            <button
              onClick={onSearch}
              disabled={isLoading}
              className="flex-1 lg:flex-none px-4 py-2 sm:py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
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
              className="flex-1 lg:flex-none px-4 py-2 sm:py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>

        {/* ── Footer: record count ── */}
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

export default SchoolWiseAttendanceFilter