import React, { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const DailyCollectionReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const userId = useSelector((state) => state.auth.userData?.id)

  const [academicYears, setAcademicYears] = useState([])
  const [standards, setStandards] = useState([])
  const [divisions, setDivisions] = useState([])
  const [ledgerOptions, setLedgerOptions] = useState([
    { value: null, label: '-- All Ledgers --' },
  ])
  const [dropdownLoading, setDropdownLoading] = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)

      const [yearRes, stdRes, divRes, ledgerRes] = await Promise.all([
        axiosInstance.post('/accyears', { branchId: BRANCH_ID, userId: String(userId) }),
        axiosInstance.post('/standards', { branchId: BRANCH_ID, userId: null }),
        axiosInstance.post('/divisions', { branchId: BRANCH_ID, userId: null }),
        axiosInstance.post('/account-ledgers', {
          group_ids: [5, 6, 8],
          branchId: BRANCH_ID,
        }).catch(() => ({ data: [] })),
      ])

      const years = yearRes?.data?.data || yearRes?.data || []
      const stds = stdRes?.data?.data || stdRes?.data || []
      const divs = divRes?.data?.data || divRes?.data || []
      const ledgers = ledgerRes?.data?.data || ledgerRes?.data || []

      setAcademicYears(Array.isArray(years) ? years : [])
      setStandards(Array.isArray(stds) ? stds : [])
      setDivisions(Array.isArray(divs) ? divs : [])

      setLedgerOptions([
        { value: null, label: '-- All Ledgers --' },
        ...(Array.isArray(ledgers) ? ledgers : []).map((l) => ({
          value: l.ledgerId || l.id,
          label: l.ledgerName || l.name,
        })),
      ])

      // Auto-select active academic year if not set
      if (!filters.accyear && Array.isArray(years) && years.length > 0) {
        const activeYear = years.find((y) => y.status === true) || years[0]
        if (activeYear?.AccYear) {
          onFilterChange('accyear', activeYear.AccYear)
        }
      }
    } catch (err) {
      console.error('Error loading filter data:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
  }

  // Helper: convert "All" selection to null
  const handleDropdownChange = (field, val) => {
    // If value is 0, empty string, undefined, or null → pass null
    const normalized =
      val === 0 || val === '' || val === undefined || val === null ? null : val
    onFilterChange(field, normalized)
  }

  const academicYearOptions = academicYears.map((y) => ({
    value: y.AccYear,
    label: y.AccYear,
  }))

  const standardOptions = [
    { value: null, label: '-- All Standards --' },
    ...standards.map((s) => ({ value: s.StandardId, label: s.Standard })),
  ]

  const divisionOptions = [
    { value: null, label: '-- All Divisions --' },
    ...divisions.map((d) => ({ value: d.DivisionId, label: d.Division })),
  ]

  const isLoading = dropdownLoading || parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
      <div className="space-y-3">
        {/* ── Filter Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">

          {/* Academic Year */}
          <div className="col-span-1">
            <Dropdown
              label="Academic Year"
              value={filters.accyear}
              onChange={(val) => onFilterChange('accyear', val || null)}
              options={academicYearOptions}
              placeholder="Select Year"
              disabled={isLoading}
              searchable
            />
          </div>

          {/* Fee Date */}
          <div className="col-span-1">
            <TextInput
              label="Fee Date"
              type="date"
              value={filters.feedate}
              onChange={(e) => onFilterChange('feedate', e.target.value)}
              size="sm"
            />
          </div>

          {/* Standard */}
          <div className="col-span-1">
            <Dropdown
              label="Standard"
              value={filters.standardid}
              onChange={(val) => handleDropdownChange('standardid', val)}
              options={standardOptions}
              placeholder="-- All --"
              disabled={isLoading}
              searchable
            />
          </div>

          {/* Division */}
          <div className="col-span-1">
            <Dropdown
              label="Division"
              value={filters.divisionid}
              onChange={(val) => handleDropdownChange('divisionid', val)}
              options={divisionOptions}
              placeholder="-- All --"
              disabled={isLoading}
              searchable
            />
          </div>

          {/* Ledger */}
          <div className="col-span-1">
            <Dropdown
              label="Ledger"
              value={filters.ledgerid}
              onChange={(val) => handleDropdownChange('ledgerid', val)}
              options={ledgerOptions}
              placeholder="-- All --"
              disabled={isLoading}
              searchable
            />
          </div>

          {/* Action Buttons */}
          <div className="col-span-1 flex items-end gap-2">
            <button
              onClick={onSearch}
              disabled={isLoading}
              className="flex-1 px-3 py-2 sm:py-1.5 bg-blue-900 hover:bg-blue-950 text-white text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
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

        {/* ── Footer ── */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
          <div className="text-xs text-gray-600">
            Showing <span className="font-semibold">{recordCount}</span> record
            {recordCount !== 1 ? 's' : ''}
          </div>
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

export default DailyCollectionReportFilter