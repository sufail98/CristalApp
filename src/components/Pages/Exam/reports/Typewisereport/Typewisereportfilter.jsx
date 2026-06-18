import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { FaSearch } from 'react-icons/fa'
import StudentSelectionModal from '../../../Admission/Registration/StudentPermission/StudentSelectionModal'
import { useSelector } from 'react-redux'

const TypeWiseReportFilter = ({
  filters,
  onFilterChange,
  onClearFilters,
  onSearch,
  recordCount,
  loading: parentLoading,
}) => {
  const branchId = useSelector((state) => state.auth.userData?.branchId) || 1
  const userId   = useSelector((state) => state.auth.userData?.id)

  const [accYearOptions, setAccYearOptions]   = useState([{ value: null, label: '-- All --' }])
  const [standardOptions, setStandardOptions] = useState([{ value: null, label: '-- All --' }])
  const [divisionOptions, setDivisionOptions] = useState([{ value: null, label: '-- All --' }])
  const [examTermOptions, setExamTermOptions] = useState([{ value: null, label: '-- All --' }])
  const [examTypeOptions, setExamTypeOptions] = useState([{ value: null, label: '-- All --' }])
  const [dropdownLoading, setDropdownLoading] = useState(false)
  const [allDivisions, setAllDivisions]       = useState([])
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)

  useEffect(() => { fetchDropdownData() }, [])

  const safe = (res) => {
    const d = res?.data?.data || res?.data?.Standard || res?.data?.Division || res?.data || []
    return Array.isArray(d) ? d : []
  }

  const fetchDropdownData = async () => {
    try {
      setDropdownLoading(true)

      const [yearRes, stdRes, divRes, termRes, typeRes] = await Promise.all([
        axiosInstance.post('/accyears',  { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
        axiosInstance.post('/standards', { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
        axiosInstance.post('/divisions', { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
        axiosInstance.post('/ExamTerms', { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
        axiosInstance.post('/ExamTypes', { branchId, userId: String(userId) }).catch(() => ({ data: [] })),
      ])

      // Academic Years
      const years = safe(yearRes)
      setAccYearOptions([
        { value: null, label: '-- All --' },
        ...years.map((y) => ({ value: y.AccYear || y.AccYearId, label: y.AccYear || y.name })),
      ])
      const active = years.find((y) => y.status === true)
      if (active) onFilterChange('AccYear', active.AccYear || active.AccYearId)

      // Standards
      const standards = safe(stdRes)
      setStandardOptions([
        { value: null, label: '-- All --' },
        ...standards.map((s) => ({ value: s.StandardId || s.id, label: s.Standard })),
      ])

      // ── Divisions — store master list + populate dropdown ──
      const divisions = safe(divRes)
      console.log('Division sample:', divisions[0])   // ← check if StandardId field exists, remove after confirming
      setAllDivisions(divisions)
      setDivisionOptions([
        { value: null, label: '-- All --' },
        ...divisions.map((d) => ({
          value: d.DivisionId || d.id,
          label: d.Division || d.name || d.DivisionId,
        })),
      ])

      // Exam Terms
      const terms = safe(termRes)
      setExamTermOptions([
        { value: null, label: '-- All --' },
        ...terms.map((et) => ({ value: et.ExamTermId, label: et.ExamTermName })),
      ])

      // Exam Types
      const types = safe(typeRes)
      setExamTypeOptions([
        { value: null, label: '-- All --' },
        ...types.map((et) => ({ value: et.ExamTypeId, label: et.ExamTypeName })),
      ])
    } catch (err) {
      console.error('Error loading filter dropdowns:', err)
      showToast.error('Failed to load filter options')
    } finally {
      setDropdownLoading(false)
    }
  }

  const handleFilterChange = (key, value) => {
    const cleanValue = value === '' ? null : value
    onFilterChange(key, cleanValue)
  }

 const handleStandardChange = (val) => {
  handleFilterChange('Standard', val)
  handleFilterChange('Division', null)

  if (val) {
    const filtered = allDivisions.filter(
      (d) => d.StandardId === Number(val) || d.Standard_Id === Number(val)  // ← THIS LINE
    )
    const list = filtered.length ? filtered : allDivisions
    setDivisionOptions([
      { value: null, label: '-- All --' },
      ...list.map((d) => ({
        value: d.DivisionId || d.id,
        label: d.Division || d.name || d.DivisionId,
      })),
    ])
  } else {
    setDivisionOptions([
      { value: null, label: '-- All --' },
      ...allDivisions.map((d) => ({
        value: d.DivisionId || d.id,
        label: d.Division || d.name || d.DivisionId,
      })),
    ])
  }
}

  const handleSearch = () => onSearch()

  const handleClearFilters = () => {
    setDivisionOptions([
      { value: null, label: '-- All --' },
      ...allDivisions.map((d) => ({
        value: d.DivisionId || d.id,
        label: d.Division || d.name || d.DivisionId,
      })),
    ])
    if (onClearFilters) onClearFilters()
  }

  const isLoading = dropdownLoading || parentLoading

  const SpinnerIcon = ({ className = 'w-3 h-3' }) => (
    <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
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
          onFilterChange('Admno', admno)
          setIsStudentModalOpen(false)
        }}
        branchId={branchId}
      />

      <div className="bg-white border-b border-gray-200 p-3 sm:p-4 m-2 rounded">
        <div className="space-y-3">

          {/* ── Row 1: AccYear | Standard | Division | Admno ── */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <div>
              <Dropdown
                label="Acc Year"
                value={filters.AccYear}
                onChange={(val) => handleFilterChange('AccYear', val)}
                options={accYearOptions}
                placeholder="-- All --"
                disabled={isLoading}
              />
            </div>
            <div>
              <Dropdown
                label="Class"
                value={filters.Standard}
                onChange={handleStandardChange}
                options={standardOptions}
                placeholder="-- All --"
                disabled={isLoading}
              />
            </div>
            <div>
              <Dropdown
                label="Division"
                value={filters.Division}
                onChange={(val) => handleFilterChange('Division', val)}
                options={divisionOptions}
                placeholder="-- All --"
                disabled={isLoading || !filters.Standard}
              />
            </div>

            {/* ── Admno (Student Picker) ── */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Admission No</label>
              <div
                onClick={() => !isLoading && setIsStudentModalOpen(true)}
                className={`w-full border rounded px-3 py-2 text-sm flex justify-between items-center cursor-pointer bg-white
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
          </div>

          {/* ── Row 2: ExamTerm | ExamType | Buttons ── */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-2">
            <div>
              <Dropdown
                label="Exam Term"
                value={filters.ExamTerm}
                onChange={(val) => handleFilterChange('ExamTerm', val)}
                options={examTermOptions}
                placeholder="-- All --"
                disabled={isLoading}
              />
            </div>
            <div>
              <Dropdown
                label="Exam Type"
                value={filters.ExamType}
                onChange={(val) => handleFilterChange('ExamType', val)}
                options={examTypeOptions}
                placeholder="-- All --"
                disabled={isLoading}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-end gap-2">
              <button
                onClick={handleSearch}
                disabled={isLoading}
                className="flex-1 px-3 py-2 sm:py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50 flex items-center justify-center gap-1"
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
                onClick={handleClearFilters}
                disabled={isLoading}
                className="flex-1 px-3 py-2 sm:py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-sm sm:text-xs font-medium rounded transition-colors disabled:opacity-50"
              >
                Clear
              </button>
            </div>
          </div>

          {/* ── Footer ── */}
          <div className="flex items-center justify-between pt-2 border-t border-gray-200">
            {/* <div className="text-xs text-gray-600">
              Showing <span className="font-semibold">{recordCount}</span> record{recordCount !== 1 ? 's' : ''}
            </div> */}
            {parentLoading && (
              <span className="text-xs text-blue-600 flex items-center gap-1">
                <SpinnerIcon />Loading...
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default TypeWiseReportFilter