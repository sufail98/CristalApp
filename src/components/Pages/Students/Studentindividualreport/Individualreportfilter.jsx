import React, { useEffect, useState } from 'react'
import Dropdown from '../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { useSelector } from 'react-redux'
import { FaSearch } from 'react-icons/fa'
import StudentSelectionModal from '../../Admission/Registration/StudentPermission/StudentSelectionModal'

const IndividualStudentReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId)
  const userId   = useSelector((state) => state.auth.userData?.id)

  // ── Standards from Redux ────────────────────────────────────────
  const { standards: rawStandards } = useSelector((state) => state.stdDiv)
  const standardList = Array.isArray(rawStandards)
    ? rawStandards
    : Array.isArray(rawStandards?.Standard)
    ? rawStandards.Standard
    : []

  const standardOptions = [
    { value: null, label: '-- Select Standard --' },
    ...standardList.map((s) => ({
      value: s.StandardId,
      label: s.Standard,
    })),
  ]

  const [accYearOptions,  setAccYearOptions]  = useState([{ value: null, label: '-- Select Year --' }])
  const [divisionOptions, setDivisionOptions] = useState([{ value: null, label: '-- Select Division --' }])
  const [examTermOptions, setExamTermOptions] = useState([{ value: null, label: '-- Select Term --' }])
  const [examTypeOptions, setExamTypeOptions] = useState([{ value: null, label: '-- Select Type --' }])

  const [dropdownLoading, setDropdownLoading] = useState(false)
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )

  const safe = (res) => {
    const d = res?.data?.data || res?.data?.Standard || res?.data?.Division || res?.data || []
    return Array.isArray(d) ? d : []
  }

  /* ─── Initial dropdown loads ────────────────────────────────── */
  useEffect(() => {
    fetchInitialDropdowns()
  }, [])

  const fetchInitialDropdowns = async () => {
    try {
      setDropdownLoading(true)
      const [yearRes, divRes, termRes, typeRes] = await Promise.all([
        axiosInstance.post('/accyears',  { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
        axiosInstance.post('/divisions', { branchId, userId: null           }).catch(() => ({ data: [] })),
        axiosInstance.post('/ExamTerms', { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
        axiosInstance.post('/ExamTypes', { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
      ])

      // ── Academic Years ──
      const years = safe(yearRes)
      setAccYearOptions([
        { value: null, label: '-- Select Year --' },
        ...years.map((y) => ({
          value: y.AccYear || y.AccYearId,
          label: y.AccYear || y.name,
        })),
      ])
      const activeYear = years.find((y) => y.status === true)
      if (activeYear) onFilterChange('AccYear', activeYear.AccYear || activeYear.AccYearId)

      // ── Divisions ──
      const divisions = safe(divRes)
      setDivisionOptions([
        { value: null, label: '-- Select Division --' },
        ...divisions.map((d) => ({
          value: d.DivisionId || d.id,
          label: d.Division || d.name || d.DivisionId,
        })),
      ])

      // ── Exam Terms ──
      const terms = safe(termRes)
      setExamTermOptions([
        { value: null, label: '-- Select Term --' },
        ...terms.map((et) => ({
          value: et.ExamTermId,
          label: et.ExamTermName,
        })),
      ])

      // ── Exam Types ──
      const types = safe(typeRes)
      setExamTypeOptions([
        { value: null, label: '-- Select Type --' },
        ...types.map((et) => ({
          value: et.ExamTypeId,
          label: et.ExamTypeName,
        })),
      ])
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

    {/* ── Modal OUTSIDE the grid ── */}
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


          {/* Academic Year */}
          <div className="col-span-1">
            <Dropdown
              label="Academic Year"
              value={filters.AccYear}
              onChange={(val) => onFilterChange('AccYear', val ?? null)}
              options={accYearOptions}
              placeholder="-- Select --"
              disabled={isLoading}
            />
          </div>

          {/* Standard */}
          <div className="col-span-1">
            <Dropdown
              label="Standard"
              value={filters.Standard}
              onChange={(val) => onFilterChange('Standard', val ?? null)}
              options={standardOptions}
              placeholder="-- Select --"
              disabled={isLoading}
            />
          </div>

          {/* Division */}
          <div className="col-span-1">
            <Dropdown
              label="Division"
              value={filters.Division}
              onChange={(val) => onFilterChange('Division', val ?? null)}
              options={divisionOptions}
              placeholder="-- Select --"
              disabled={isLoading}
            />
          </div>

          {/* Exam Term */}
          <div className="col-span-1">
            <Dropdown
              label="Exam Term"
              value={filters.ExamTerm}
              onChange={(val) => onFilterChange('ExamTerm', val ?? null)}
              options={examTermOptions}
              placeholder="-- Select --"
              disabled={isLoading}
            />
          </div>

          {/* Exam Type */}
          <div className="col-span-1">
            <Dropdown
              label="Exam Type"
              value={filters.ExamType}
              onChange={(val) => onFilterChange('ExamType', val ?? null)}
              options={examTypeOptions}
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
        </div>
      </div>
    </div>
  )
}

export default IndividualStudentReportFilter