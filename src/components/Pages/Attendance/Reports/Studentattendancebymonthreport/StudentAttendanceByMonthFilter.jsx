import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import { FaSearch } from 'react-icons/fa'
import StudentSelectionModal from '../../../Admission/Registration/StudentPermission/StudentSelectionModal'

const MONTH_OPTIONS = [
  { value: null,  label: '-- Select Month --' },
  { value: 1,     label: 'January' },
  { value: 2,     label: 'February' },
  { value: 3,     label: 'March' },
  { value: 4,     label: 'April' },
  { value: 5,     label: 'May' },
  { value: 6,     label: 'June' },
  { value: 7,     label: 'July' },
  { value: 8,     label: 'August' },
  { value: 9,     label: 'September' },
  { value: 10,    label: 'October' },
  { value: 11,    label: 'November' },
  { value: 12,    label: 'December' },
]

const StudentAttendanceByMonthFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId)
  const userId   = useSelector((state) => state.auth.userData?.id)

  const [accYearOptions,  setAccYearOptions]  = useState([{ value: null, label: '-- Select Year --' }])
  const [dropdownLoading, setDropdownLoading] = useState(false)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  const safe = (res) => {
    const d = res?.data?.data || res?.data || []
    return Array.isArray(d) ? d : []
  }

  /* ─── Load dropdowns on mount ─────────────────────────────────── */
  useEffect(() => {
    fetchInitialDropdowns()
  }, [])

  const fetchInitialDropdowns = async () => {
    try {
      setDropdownLoading(true)
      const yearRes = await axiosInstance
        .post('/accyears', { branchId, userId: String(userId) })
        .catch(() => ({ data: [] }))

      const years = safe(yearRes)
      setAccYearOptions([
        { value: null, label: '-- Select Year --' },
        ...years.map((y) => ({
          value: y.AccYear || y.AccYearId,
          label: y.AccYear || y.name,
        })),
      ])

      // Auto-select active academic year
      const activeYear = years.find((y) => y.status === true)
      if (activeYear) {
        onFilterChange('accYear', activeYear.AccYear || activeYear.AccYearId)
      }
    } catch (err) {
      console.error('Error loading filter data:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
  }

  const isLoading = dropdownLoading || parentLoading

  return (
    <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">

      {/* ── Student Selection Modal ── */}
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          onFilterChange('admno', admno)
          setIsStudentModalOpen(false)
        }}
        branchId={branchId}
      />

      <div className="space-y-3">
        {/* ── Filter Grid ── */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-8 gap-2">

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
              <span className={filters.admno ? 'text-gray-900' : 'text-gray-400'}>
                {filters.admno || 'Select Student'}
              </span>
              <div className="flex items-center gap-1 flex-shrink-0">
                {filters.admno && (
                  <span
                    onClick={(e) => {
                      e.stopPropagation()
                      onFilterChange('admno', '')
                    }}
                    className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
                    title="Clear"
                  >✕</span>
                )}
                <FaSearch size={11} className="text-gray-400" />
              </div>
            </div>
          </div>

          {/* Month */}
          <div className="col-span-1">
            <Dropdown
              label="Month"
              value={filters.month}
              onChange={(val) => onFilterChange('month', val ?? null)}
              options={MONTH_OPTIONS}
              placeholder="-- Select --"
              disabled={isLoading}
            />
          </div>

          {/* Academic Year */}
          <div className="col-span-1">
            <Dropdown
              label="Academic Year"
              value={filters.accYear}
              onChange={(val) => onFilterChange('accYear', val ?? null)}
              options={accYearOptions}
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

export default StudentAttendanceByMonthFilter