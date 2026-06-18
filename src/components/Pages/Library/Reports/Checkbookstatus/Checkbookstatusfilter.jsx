import React, { useState, useEffect, useCallback } from 'react'
import { useSelector } from 'react-redux'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const CheckBookStatusFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId)
  const userId   = useSelector((state) => state.auth.userData.id)

  const [bookDetails, setBookDetails] = useState([])
  const [dataLoading, setDataLoading] = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  /* ─── Fetch Books ────────────────────────────────────────────── */
const fetchBooks = useCallback(async () => {
  try {
    const res = await axiosInstance.post('/librarybooks', {
      branchId: branchId ? String(branchId) : String(1),
      userId:   String(userId),
    })
    const details = Array.isArray(res.data?.book_details) ? res.data.book_details : []
    setBookDetails(details)

    // Auto-select first book if filter is empty
  
    if (details.length > 0 && !filters.BookNo) {
      const firstBookNo = details[0].BookNo
      onFilterChange('BookNo', firstBookNo)
      setTimeout(() => onSearch({ BookNo: firstBookNo }), 0)  // ensure state is set first
    }
  } catch (err) {
    console.error('Fetch library books failed:', err)
    showToast.error('Failed to load books')
  }
}, [branchId, userId])

  useEffect(() => {
    const loadAll = async () => {
      setDataLoading(true)
      await fetchBooks()
      setDataLoading(false)
    }
    loadAll()
  }, [fetchBooks])


  const isLoading = parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">

          {/* Book No */}
          <div className="col-span-1 -mt-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Book No
            </label>
            <select
              value={filters.BookNo || ''}
              onChange={(e) => onFilterChange('BookNo', e.target.value)}
              disabled={isLoading || dataLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-900
                         focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400
                         disabled:bg-gray-100 disabled:cursor-not-allowed hover:border-blue-400 transition-colors"
            >
              
              {bookDetails.map((b) => (
<option key={b.BookDetailsId} value={b.BookNo}>
  {b.BookNo}
</option>
              ))}
            </select>
          </div>


          {/* Action Buttons */}
          <div className="col-span-2 flex items-end gap-2 pb-0.5">
            <button
              onClick={() => onSearch()}
              disabled={isLoading || dataLoading}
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
              disabled={isLoading || dataLoading}
              className="h-[28px] flex-1 px-3 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm font-medium rounded transition-colors disabled:opacity-50"
            >
              Clear
            </button>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
          {(isLoading || dataLoading) && (
            <span className="text-xs text-blue-600 flex items-center gap-1">
              <SpinnerIcon />
              Loading...
            </span>
          )}
          {!isLoading && !dataLoading && typeof recordCount === 'number' && (
            <span className="text-xs text-gray-500">
              {recordCount} record{recordCount !== 1 ? 's' : ''} found
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default CheckBookStatusFilter