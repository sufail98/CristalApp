import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const AccountGroupReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const [currencyOptions, setCurrencyOptions] = useState([
    { value: '', label: '-- All --' },
  ])
  const [dropdownLoading, setDropdownLoading] = useState(false)

  /* ================= FETCH DROPDOWN DATA ================= */
  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)
      const res = await axiosInstance.get('/currencies')
      const currencies = res.data?.data || res.data || []

      // Confirmed field names: currencyId, currencyName
      const mapped = currencies
        .filter((item) => item.currencyId)
        .map((item) => ({
          value: item.currencyId,
          label: item.currencyName,
        }))

      setCurrencyOptions([
        { value: '', label: '-- Select Currency --' },
        ...mapped,
      ])

      // Auto-select: prefer isDefault/status===true, fallback to first
      const defaultCurrency =
        currencies.find((item) => item.isDefault === true) ||
        currencies.find((item) => item.status === true) ||
        currencies[0]

      if (defaultCurrency?.currencyId) {
        onFilterChange('currencyId', defaultCurrency.currencyId)
      }
    } catch (err) {
      console.error('Error loading currencies:', err)
      showToast.error('Failed to load currencies')
    } finally {
      setDropdownLoading(false)
    }
  }

  const isLoading = dropdownLoading || parentLoading
  const isCurrencyMissing = !filters.currencyId

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
      <div className="space-y-3">

        {/* ── Filter Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-2">

          {/* From Date */}
          <div className="col-span-1">
            <TextInput
              label="From Date"
              type="date"
              value={filters.fromDate}
              onChange={(e) => onFilterChange('fromDate', e.target.value)}
              size="sm"
            />
          </div>

          {/* To Date */}
          <div className="col-span-1">
            <TextInput
              label="To Date"
              type="date"
              value={filters.toDate}
              onChange={(e) => onFilterChange('toDate', e.target.value)}
              size="sm"
            />
          </div>

          {/* Currency */}
          <div className="col-span-1">
            <Dropdown
              label="Currency"
              value={filters.currencyId}
              onChange={(val) => onFilterChange('currencyId', val)}
              options={currencyOptions}
              placeholder="-- All --"
              disabled={isLoading}
            />
          </div>

          {/* Action Buttons — full width on mobile, 2 cols on desktop */}
          <div className="col-span-2 lg:col-span-2 flex items-end gap-2">
            <div className="flex-1 flex flex-col gap-1">
              {isCurrencyMissing && !isLoading && (
                <span className="text-xs text-red-500">Select a currency</span>
              )}
              <button
                onClick={onSearch}
                disabled={isLoading || isCurrencyMissing}
                className="w-full px-3 py-2 sm:py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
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
            </div>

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

export default AccountGroupReportFilter