import React, { useEffect, useState } from 'react'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { FaSearch } from 'react-icons/fa'
import StudentSelectionModal from '../../Admission/Registration/StudentPermission/StudentSelectionModal'

const BRANCH_ID = 1

const FeesPaidListFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onGenerateReport,
  recordCount,
  generating,
  errors = {},
}) => {
  const [accYearOptions, setAccYearOptions]         = useState([])
  const [loading, setLoading]                       = useState(false)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  useEffect(() => {
    fetchDropdownData()
  }, [])

  const fetchDropdownData = async () => {
  try {
    setLoading(true)
    const res  = await axiosInstance.post(`/accyears`, { branchId: BRANCH_ID, userId: null }).catch(() => ({ data: [] }))
    const data = res?.data?.data || res?.data || []
    const years = Array.isArray(data) ? data : []

    setAccYearOptions(years)

    const activeYear = years.find((y) => y.status === true) || years[0]
    if (activeYear) {
      onFilterChange('accYear', activeYear.AccYear || activeYear.AccYearId)
    }
  } catch (err) {
    console.error('Error loading acc years:', err)
    showToast.error('Failed to load academic years')
  } finally {
    setLoading(false)
  }
}

  return (
    <>
      {/* Student Selection Modal — same pattern as DiaryStudentReport */}
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          onFilterChange('admno', admno)
          setIsStudentModalOpen(false)
        }}
        branchId={BRANCH_ID}
      />

      <div className="bg-white border-b border-gray-200 p-4 m-2 rounded">
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">

            {/* Acc Year */}
            <div className="flex flex-col gap-0.5">
              <label className="text-xs font-medium text-gray-600">Acc Year *</label>
              <select
                value={filters.accYear}
                onChange={(e) => onFilterChange('accYear', e.target.value)}
                disabled={loading || generating}
                className="text-xs border border-gray-300 rounded px-2 py-1.5 bg-white
                           focus:outline-none focus:ring-1 focus:ring-blue-400 disabled:opacity-50"
              >
                <option value="">-- Select --</option>
                {accYearOptions.map((y) => (
                  <option key={y.AccYearId || y.AccYear} value={y.AccYear || y.AccYearId}>
                    {y.AccYear || y.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Admission No — clickable field that opens StudentSelectionModal */}
            <div className="flex flex-col gap-0.5">
              <label className="text-xs font-medium text-gray-600">
                Admission No *
              </label>
              <div
                onClick={() => !generating && setIsStudentModalOpen(true)}
                className={`flex items-center justify-between text-xs border rounded px-2 py-1.5
                            bg-white cursor-pointer hover:border-blue-400 transition-colors
                            ${errors.admno ? 'border-red-500' : 'border-gray-300'}
                            ${generating ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''}`}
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
                      className="w-4 h-4 flex items-center justify-center rounded-full
                                 bg-gray-300 hover:bg-red-400 hover:text-white
                                 text-gray-600 text-xs cursor-pointer transition-colors"
                      title="Clear"
                    >
                      x
                    </span>
                  )}
                  <FaSearch size={11} className="text-gray-400" />
                </div>
              </div>
              {errors.admno && (
                <p className="text-red-500 text-xs mt-0.5">{errors.admno}</p>
              )}
            </div>

            {/* Generate */}
            <div className="flex items-end col-span-2 sm:col-span-1 lg:col-span-1">
              <button
                onClick={onGenerateReport}
                disabled={generating || !filters.accYear || !filters.admno}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5
                            text-xs font-medium rounded transition-colors
                            ${generating || !filters.accYear || !filters.admno
                              ? 'bg-blue-300 text-white cursor-not-allowed'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
              >
                {generating ? (
                  <>
                    <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Loading...
                  </>
                ) : (
                  <><FaSearch size={11} /> Generate</>
                )}
              </button>
            </div>

            {/* Clear */}
            <div className="flex items-end col-span-2 sm:col-span-1 lg:col-span-1">
              <button
                onClick={onClearFilters}
                disabled={generating}
                className="flex-1 px-3 py-1.5 bg-gray-300 hover:bg-gray-400
                           text-gray-800 text-xs font-medium rounded transition-colors disabled:opacity-50"
              >
                Clear Filters
              </button>
            </div>

          </div>
        </div>
      </div>
    </>
  )
}

export default FeesPaidListFilter