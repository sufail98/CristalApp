import React, { useEffect, useState } from 'react'
import Dropdown from '../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { FaSearch } from 'react-icons/fa'
import StudentSelectionModal from '../../Admission/Registration/StudentPermission/StudentSelectionModal'
import { useSelector } from 'react-redux'
import TextInput from '../../../Common/LayOut/Textinput'

const FeeSettingStudentFilter = ({
  filters,
  onFilterChange,
  onSearch,
  onClearFilters,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1)

  const [accYearOptions,   setAccYearOptions]   = useState([{ value: null, label: '-- All --' }])
  const [standardOptions,  setStandardOptions]  = useState([{ value: null, label: '-- All --' }])
  const [divisionOptions,  setDivisionOptions]  = useState([{ value: null, label: '-- All --' }])
  const [dropdownLoading,  setDropdownLoading]  = useState(false)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  useEffect(() => { fetchDropdownData() }, [])

  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)
      const safe = (res) => {
        const d = res?.data?.data || res?.data || []
        return Array.isArray(d) ? d : []
      }

      const [yearRes, stdRes, divRes] = await Promise.all([
  axiosInstance.post(`/accyears`,   { branchId, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/standards`,  { branchId, userId: null }).catch(() => ({ data: [] })),
  axiosInstance.post(`/divisions`,  { branchId, userId: null }).catch(() => ({ data: [] })),
])

      // Academic Years — auto-select active year
      const years = safe(yearRes)
      setAccYearOptions([
        { value: null, label: '-- All --' },
        ...years.map((y) => ({ value: y.AccYear || y.AccYearId, label: y.AccYear || y.name })),
      ])
      const active = years.find((y) => y.status === true)
      if (active) onFilterChange('accyear', active.AccYear || active.AccYearId)

      // Standards
      const standards = safe(stdRes)
      setStandardOptions([
        { value: null, label: '-- All --' },
        ...standards.map((s) => ({ value: s.StandardId || s.id, label: s.Standard })),
      ])

      // Divisions
      const divisions = safe(divRes)
      setDivisionOptions([
        { value: null, label: '-- All --' },
        ...divisions.map((d) => ({
          value: d.DivisionId || d.id,
          label: d.Division || d.name || d.DivisionId,
        })),
      ])
    } catch (err) {
      console.error('Error loading filter dropdowns:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
  }

  const handleFilterChange = (key, value) => {
    onFilterChange(key, value === '' ? null : value)
  }

  const isLoading = dropdownLoading || parentLoading

  const SpinnerIcon = () => (
    <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  return (
    <>
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          onFilterChange('admno', admno)
          setIsStudentModalOpen(false)
        }}
        branchId={branchId}
      />

      <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
        <div className="space-y-3">

          {/* ── Row 1: AccYear | Standard | Division | Admno | Name ── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            <Dropdown
              label="Acc Year"
              value={filters.accyear}
              onChange={(val) => handleFilterChange('accyear', val)}
              options={accYearOptions}
              placeholder="-- All --"
              disabled={isLoading}
            />
            <Dropdown
              label="Class"
              value={filters.standardId}
              onChange={(val) => {
                handleFilterChange('standardId', val)
                handleFilterChange('divisionId', null)
              }}
              options={standardOptions}
              placeholder="-- All --"
              disabled={isLoading}
            />
            <Dropdown
              label="Division"
              value={filters.divisionId}
              onChange={(val) => handleFilterChange('divisionId', val)}
              options={divisionOptions}
              placeholder="-- All --"
              disabled={isLoading || !filters.standardId}
            />

            {/* Admno — Student Picker */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Admission No</label>
              <div
                onClick={() => !isLoading && setIsStudentModalOpen(true)}
                className={`w-full h-[28px] border rounded px-3 text-sm flex justify-between items-center cursor-pointer bg-white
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
                        onFilterChange('admno', null)
                      }}
                      className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
                      title="Clear"
                    >✕</span>
                  )}
                  <FaSearch size={11} className="text-gray-400" />
                </div>
              </div>
            </div>

            {/* Name — moved inside the grid */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
              <TextInput
                placeholder="Search by Name"
                value={filters.name || ''}
                onChange={(e) => onFilterChange('name', e.target.value || null)}
              />
            </div>
          </div>

          {/* ── Row 2: From Date | To Date | Buttons ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">

            {/* From Date */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">From Date</label>
              <input
                type="date"
                value={filters.fromdate || ''}
                onChange={(e) => handleFilterChange('fromdate', e.target.value || null)}
                disabled={isLoading}
                className="w-full h-[28px] border border-gray-300 rounded px-3 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            {/* To Date */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">To Date</label>
              <input
                type="date"
                value={filters.todate || ''}
                onChange={(e) => handleFilterChange('todate', e.target.value || null)}
                disabled={isLoading}
                className="w-full h-[28px] border border-gray-300 rounded px-3 text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            {/* Search + Clear — span remaining 2 cols */}
            <div className="flex items-end gap-2 col-span-2 sm:col-span-2">
              <button
                onClick={onSearch}
                disabled={isLoading}
                className="flex-1 px-3 py-1.5 bg-blue-950 hover:bg-blue-900 text-white text-xs font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
              >
                {parentLoading ? (
                  <><SpinnerIcon /> Loading...</>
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
                className="flex-1 px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-xs font-medium rounded transition-colors disabled:opacity-50"
              >
                Clear
              </button>
            </div>
          </div>

        </div>
      </div>
    </>
  )
}

export default FeeSettingStudentFilter