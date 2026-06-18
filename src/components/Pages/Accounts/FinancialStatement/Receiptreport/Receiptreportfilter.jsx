import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const ReceiptReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const [ledgerOptions, setLedgerOptions] = useState([{ value: '', label: '-- All --' }])
  const [employeeOptions, setEmployeeOptions] = useState([{ value: '', label: '-- All --' }])
  const [dropdownLoading, setDropdownLoading] = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  /* ─── Fetch dropdown data ─────────────────────────────── */
  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)

      // Fetch ledgers
      const ledgerRes = await axiosInstance.post('/account-ledgers', {
        group_ids: [5, 6, 8],
        branchId: 1,
      })
      const ledgers = ledgerRes.data?.data || ledgerRes.data || []
      setLedgerOptions([
        { value: '', label: '-- All Ledgers --' },
        ...ledgers.map((l) => ({
          value: l.ledgerId || l.id,
          label: l.ledgerName || l.name,
        })),
      ])

      // Fetch employees (if endpoint exists)
      try {
        const empRes = await axiosInstance.post('/employees', {
  branchId: 1,
  userId: null,
})
        const employees = empRes.data?.data || empRes.data || []
        setEmployeeOptions([
          { value: '', label: '-- All Employees --' },
          ...employees.map((e) => ({
            value: e.employeeId || e.id,
            label: e.employeeName || e.name,
          })),
        ])
      } catch {
        // Silently ignore if employees endpoint doesn't exist
      }
    } catch (err) {
      console.error('Error loading filter data:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
  }

  const detailedOptions = [
    { value: true, label: 'Detailed' },
    { value: false, label: 'Summary' },
  ]

  const isLoading = dropdownLoading || parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
      <div className="space-y-3">

        {/* ── Filter Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">

          {/* From Date */}
          <div className="col-span-1">
            <TextInput
              label="From Date"
              type="date"
              value={filters.fromdate}
              onChange={(e) => onFilterChange('fromdate', e.target.value)}
              size="sm"
            />
          </div>

          {/* To Date */}
          <div className="col-span-1">
            <TextInput
              label="To Date"
              type="date"
              value={filters.todate}
              onChange={(e) => onFilterChange('todate', e.target.value)}
              size="sm"
            />
          </div>

          {/* Ledger */}
          <div className="col-span-1">
            <Dropdown
              label="Ledger"
              value={filters.ledgerid}
              onChange={(val) => onFilterChange('ledgerid', val)}
              options={ledgerOptions}
              placeholder="-- All --"
              disabled={isLoading}
            />
          </div>

          {/* Employee */}
          <div className="col-span-1">
            <Dropdown
              label="Employee"
              value={filters.employeeid}
              onChange={(val) => onFilterChange('employeeid', val)}
              options={employeeOptions}
              placeholder="-- All --"
              disabled={isLoading}
            />
          </div>

          {/* Report Type */}
          <div className="col-span-1">
            <Dropdown
              label="Report Type"
              value={filters.detailed}
              onChange={(val) => onFilterChange('detailed', val)}
              options={detailedOptions}
              placeholder="Detailed"
              disabled={isLoading}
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

        {/* ── Footer: record count + loading ── */}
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

export default ReceiptReportFilter