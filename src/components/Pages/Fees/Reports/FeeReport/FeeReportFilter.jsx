import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const CRITERIA_OPTIONS = [
  { value: '', label: '-- Select --' },
  { value: '<', label: '< (Less Than)' },
  { value: '>', label: '> (Greater Than)' },
  { value: '=', label: '= (Equal To)' },
]

const FeeReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onGenerateReport,
  paidCount,
  pendingCount,
  generating,
}) => {
  const [accYearOptions, setAccYearOptions] = useState([{ value: '', label: '-- Select --' }])
  const [classOptions, setClassOptions] = useState([{ value: '', label: '-- All --' }])
  const [divisionOptions, setDivisionOptions] = useState([{ value: '', label: '-- All --' }])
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

      const [yearRes, stdRes, divRes, monthRes] = await Promise.all([
  axiosInstance.post(`/accyears`,   { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/standards`,  { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/divisions`,  { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/feemonths`,  { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] })),
])

      const years = safe(yearRes)
      setAccYearOptions([
        { value: '', label: '-- Select --' },
        ...years.map((item) => ({
          value: item.AccYear || item.AccYearId,
          label: item.AccYear || item.name,
        })),
      ])
      const activeYear = years.find((item) => item.status === true)
      if (activeYear) {
        onFilterChange('accYear', activeYear.AccYear || activeYear.AccYearId)
      }

      const standards = safe(stdRes)
      setClassOptions([
        { value: '', label: '-- All --' },
        ...standards.map((item) => ({
          value: item.StandardId,
          label: item.Standard,
        })),
      ])

      const divisions = safe(divRes)
      setDivisionOptions([
        { value: '', label: '-- All --' },
        ...divisions.map((item) => ({
          value: item.DivisionId,
          label: item.Division,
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

  const hasGenerated = paidCount > 0 || pendingCount > 0

  return (
    <div className="bg-white border-b border-gray-200 p-4 m-2 rounded">
      <div className="space-y-3">

        {/* Filter Row — 2 cols on mobile, 4 on sm, original 8-col on lg+ */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          <Dropdown
            label="Acc Year *"
            value={filters.accYear}
            onChange={(val) => onFilterChange('accYear', val)}
            options={accYearOptions}
            placeholder="-- Select --"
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
            label="Division"
            value={filters.divisionId}
            onChange={(val) => onFilterChange('divisionId', val)}
            options={divisionOptions}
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
          <Dropdown
            label="Criteria"
            value={filters.criteria}
            onChange={(val) => onFilterChange('criteria', val)}
            options={CRITERIA_OPTIONS}
            placeholder="-- Select --"
            disabled={loading}
          />
          <TextInput
            label="Check Amount"
            type="number"
            value={filters.checkAmnt}
            onChange={(e) => onFilterChange('checkAmnt', e.target.value)}
            placeholder="Amount..."
            size="sm"
          />

          {/* Generate button — full width pair on mobile, single cell on desktop */}
          <div className="flex items-end col-span-2 sm:col-span-2 lg:col-span-1">
            <button
              onClick={onGenerateReport}
              disabled={generating || !filters.accYear}
              className={`flex-1 px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                generating || !filters.accYear
                  ? 'bg-blue-300 text-white cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {generating ? (
                <span className="flex items-center justify-center gap-1">
                  <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Loading...
                </span>
              ) : (
                'Generate Report'
              )}
            </button>
          </div>

          {/* Clear button — full width pair on mobile, single cell on desktop */}
          <div className="flex items-end col-span-2 sm:col-span-2 lg:col-span-1">
            <button
              onClick={onClearFilters}
              className="flex-1 px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-xs font-medium rounded transition-colors"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Paid / Pending Radio Buttons */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 border-t border-gray-200">
          <span className="text-xs font-semibold text-gray-600">List Type:</span>

          {[
            { value: 'paid', label: 'Paid List', count: paidCount, color: 'text-green-600' },
            { value: 'pending', label: 'Pending List', count: pendingCount, color: 'text-red-500' },
          ].map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 cursor-pointer select-none"
            >
              <input
                type="radio"
                name="listType"
                value={opt.value}
                checked={filters.listType === opt.value}
                onChange={() => onFilterChange('listType', opt.value)}
                className="accent-blue-600 w-3.5 h-3.5"
              />
              <span className="text-xs font-medium text-gray-700">{opt.label}</span>
              {hasGenerated && (
                <span className={`text-xs font-bold ${opt.color}`}>
                  ({opt.count})
                </span>
              )}
            </label>
          ))}
        </div>

      </div>
    </div>
  )
}

export default FeeReportFilter