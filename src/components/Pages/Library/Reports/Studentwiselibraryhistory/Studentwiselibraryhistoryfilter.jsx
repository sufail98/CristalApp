import React, { useState } from 'react'
import { useSelector } from 'react-redux'
import { FaSearch } from 'react-icons/fa'
import StudentSelectionModal from '../../../Admission/Registration/StudentPermission/StudentSelectionModal'

const StudentWiseLibraryHistoryFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId)

  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  const isLoading = parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">

      {/* ── Student Selection Modal ── */}
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          onFilterChange('Admno', admno)
          setIsStudentModalOpen(false)
        }}
        branchId={branchId}
      />

      <div className="space-y-3">
        {/* ── Filter Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">

          {/* Admission No */}
          <div className="col-span-1 -mt-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Adm No
            </label>
            <div
              onClick={() => !isLoading && setIsStudentModalOpen(true)}
              className={`w-full border rounded px-3 h-[30px] text-sm flex justify-between items-center cursor-pointer bg-white
                          ${isLoading ? 'bg-gray-100 cursor-not-allowed' : 'hover:border-blue-400'}
                          border-gray-300`}
            >
              <span className={filters.Admno ? 'text-gray-900' : 'text-gray-400'}>
                {filters.Admno || 'Select Student'}
              </span>
              <div className="flex items-center gap-1 flex-shrink-0">
                {filters.Admno && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation()
                      onFilterChange('Admno', '')
                    }}
                    className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
                    title="Clear"
                  >✕</span>
                )}
                <FaSearch size={11} className="text-gray-400" />
              </div>
            </div>
          </div>

          {/* From Date */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              From Date
            </label>
            <input
              type="date"
              value={filters.FromDate || ''}
              onChange={(e) => onFilterChange('FromDate', e.target.value)}
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-900
                         focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400
                         disabled:bg-gray-100 disabled:cursor-not-allowed hover:border-blue-400 transition-colors"
            />
          </div>

          {/* To Date */}
          <div className="col-span-1">
            <label className="block text-xs font-medium text-gray-700 mb-1">
              To Date
            </label>
            <input
              type="date"
              value={filters.ToDate || ''}
              onChange={(e) => onFilterChange('ToDate', e.target.value)}
              disabled={isLoading}
              className="w-full border border-gray-300 rounded px-2 h-[30px] text-sm text-gray-900
                         focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400
                         disabled:bg-gray-100 disabled:cursor-not-allowed hover:border-blue-400 transition-colors"
            />
          </div>

          {/* Action Buttons */}
          <div className="col-span-2 flex items-end gap-2 pb-0.5">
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
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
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
          {/* {!isLoading && recordCount > 0 && (
            <span className="text-xs text-gray-500">
              {recordCount} record{recordCount !== 1 ? 's' : ''} found
            </span>
          )} */}
        </div>
      </div>
    </div>
  )
}

export default StudentWiseLibraryHistoryFilter