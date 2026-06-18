import React, { useEffect, useState, useCallback } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'

// Today's date as YYYY-MM-DD
const getTodayStr = () => new Date().toISOString().split('T')[0]

const AccountLedgerReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId)
  const userId   = useSelector((state) => state.auth.userData?.id)

  const [currencyOptions,  setCurrencyOptions]  = useState([{ value: null, label: '-- Select Currency --' }])
  const [ledgerOptions,    setLedgerOptions]    = useState([{ value: 'All', label: '-- All Ledgers --' }])
  const [dropdownLoading,  setDropdownLoading]  = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  /* ─── Fetch Currencies: GET /currencies ───────────────────────── */
 const fetchCurrencies = useCallback(async () => {
  try {
    const res = await axiosInstance.get('/currencies')
    const currencies = res.data?.data || res.data || []

    setCurrencyOptions([
      { value: null, label: '-- Select Currency --' },
      ...currencies.map((c) => ({
        value: c.currencyId || c.id,
        label: `${c.currencySymbol ? c.currencySymbol + ' - ' : ''}${c.currencyName || c.name || ''}`,
      })),
    ])
  } catch (err) {
    console.error('Fetch currencies failed:', err)
  }
}, [])

  /* ─── Fetch Ledgers: POST /account-ledgers ────────────────────── */
  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)
      const ledgerRes = await axiosInstance.post('/account-ledgers', {
        group_ids: [5, 6, 8],
        branchId: branchId || 1,
      })
      const ledgers = ledgerRes.data?.data || ledgerRes.data || []
      setLedgerOptions([
        { value: 'All', label: '-- All Ledgers --' },
        ...ledgers.map((l) => ({
          value: l.ledgerId || l.id,
          label: l.ledgerName || l.name,
        })),
      ])
    } catch (err) {
      console.error('Error loading filter data:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
  }

  /* ─── Load on mount ───────────────────────────────────────────── */
  useEffect(() => {
    fetchCurrencies()
    fetchDropdownData()
  }, [fetchCurrencies])

  const isLoading = dropdownLoading || parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
      <div className="space-y-3">
        {/* ── Filter Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-8 gap-2">

          {/* From Date — defaults to today */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">From Date</label>
            <input
              type="date"
              value={filters.fromDate || getTodayStr()}
              onChange={(e) => onFilterChange('fromDate', e.target.value)}
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-800
                focus:outline-none focus:border-blue-400 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          {/* To Date — defaults to today */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">To Date</label>
            <input
              type="date"
              value={filters.toDate || getTodayStr()}
              onChange={(e) => onFilterChange('toDate', e.target.value)}
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-800
                focus:outline-none focus:border-blue-400 disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

        {/* Ledger Name */}
<div className="col-span-1">
  <Dropdown
    label="Ledger Name"
    value={filters.ledgerName || null}
    onChange={(val) =>
      onFilterChange(
        'ledgerName',
        !val || val === 'All' ? null : val
      )
    }
    options={ledgerOptions}
    placeholder="-- Select --"
    disabled={isLoading}
  />
</div>

{/* Currency */}
<div className="col-span-1">
  <Dropdown
    label="Currency"
    value={filters.currencyId || null}
    onChange={(val) =>
      onFilterChange(
        'currencyId',
        !val ? null : val
      )
    }
    options={currencyOptions}
    placeholder="-- Select --"
    disabled={isLoading}
  />
</div>
          {/* Action Buttons */}
          <div className="col-span-2 flex items-start gap-2 pt-5">
            <button
              onClick={onSearch}
              disabled={isLoading}
              className="h-[28px] flex-1 px-3 bg-blue-900 hover:bg-blue-950 text-white text-sm font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
            >
              {parentLoading ? (
                <><SpinnerIcon />Loading...</>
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
              className="h-[28px] flex-1 px-3 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm font-medium rounded transition-colors disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
          {isLoading && (
            <span className="text-xs text-blue-600 flex items-center gap-1">
              <SpinnerIcon />
              Loading...
            </span>
          )}
          {!isLoading && recordCount > 0 && (
            <span className="text-xs text-gray-500">
              {recordCount} record{recordCount !== 1 ? 's' : ''} found
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default AccountLedgerReportFilter