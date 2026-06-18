import React, { useEffect, useState } from 'react'
import Dropdown from '../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'

const BRANCH_ID = 1

const FeeSettingsFilter = ({ filters, onFilterChange, onClearFilters }) => {
  const [accYearOptions, setAccYearOptions] = useState([{ value: '', label: '-- All --' }])
  const [classOptions, setClassOptions] = useState([{ value: '', label: '-- All --' }])
  const [feeMonthOptions, setFeeMonthOptions] = useState([{ value: '', label: '-- All --' }])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
    try {
      setLoading(true)
      const safe = (res) => {
        const d = res?.data?.data || res?.data || []
        return Array.isArray(d) ? d : []
      }

   const [yearRes, stdRes, monthRes] = await Promise.all([
  axiosInstance.post(`/accyears`, { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/standards`, { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/feemonths`, { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
])

const years = safe(yearRes)
setAccYearOptions([
  { value: '', label: '-- All --' },
  ...years.map((item) => ({
    value: item.AccYear || item.AccYearId,
    label: item.AccYear || item.name,
  })),
])

      const standards = safe(stdRes)
      setClassOptions([
        { value: '', label: '-- All --' },
        ...standards.map((item) => ({
          value: item.StandardId,
          label: item.Standard,
        })),
      ])

      const months = safe(monthRes)
      setFeeMonthOptions([
        { value: '', label: '-- All --' },
        ...months.map((item) => ({
          value: item.FeeMonthId,
          label: item.FeeMonth,
        })),
      ])
    } catch (err) {
      console.error('Error loading filter dropdowns:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setLoading(false)
    }
  }

  const hasActiveFilter = filters.accYear || filters.standardId || filters.feeMonthId

  return (
    <div className="bg-white border-b border-gray-200 p-4 m-2 rounded">
      <div className="grid grid-cols-8 gap-2 items-end">
        <Dropdown
    label="Acc Year"
    value={filters.accYear}
    onChange={(val) => onFilterChange('accyear', val)}
    options={accYearOptions}
    placeholder="-- All --"
    disabled={loading}
  />
        <Dropdown
          label="Class"
          value={filters.standardId}
          onChange={(val) => onFilterChange('standardId', val)}
          options={classOptions}
          placeholder="-- All --"
          disabled={loading}
        />
        <Dropdown
          label="Fee Month"
          value={filters.feeMonthId}
          onChange={(val) => onFilterChange('feeMonthId', val)}
          options={feeMonthOptions}
          placeholder="-- All --"
          disabled={loading}
        />

        {/* Clear button — only visible when a filter is active */}
        {hasActiveFilter && (
          <div className="flex items-end">
            <button
              onClick={onClearFilters}
              className="flex-1 px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-xs font-medium rounded transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default FeeSettingsFilter