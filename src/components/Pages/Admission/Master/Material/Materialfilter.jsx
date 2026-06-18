import React, { useEffect, useState } from 'react'
import Dropdown from '../../../../Common/Dropdown'
import { useSelector } from 'react-redux'

const MaterialFilter = ({ filters, onFilterChange, onClearFilters }) => {
  const accYearsData = useSelector((state) => state.accYear?.accYears || [])
  const { standards: rawStandards } = useSelector((state) => state.stdDiv)

  const standardList = Array.isArray(rawStandards)
    ? rawStandards
    : Array.isArray(rawStandards?.Standard)
    ? rawStandards.Standard
    : []

  const [standardOptions, setStandardOptions] = useState([{ value: '', label: '-- All --' }])
  const [divisionOptions, setDivisionOptions] = useState([{ value: '', label: '-- All --' }])
  const [accYearOptions, setAccYearOptions] = useState([{ value: '', label: '-- All --' }])

  /* Sync accYears from Redux */
  useEffect(() => {
    if (accYearsData.length > 0) {
      setAccYearOptions([
        { value: '', label: '-- All --' },
        ...accYearsData.map((item) => ({
          value: item.AccYear || item.AccYearId,
          label: item.AccYear || item.name,
        })),
      ])
    }
  }, [accYearsData])

  /* Sync standards & divisions from Redux */
  useEffect(() => {
    if (standardList.length === 0) return

    setStandardOptions([
      { value: '', label: '-- All --' },
      ...standardList.map((s) => ({
        value: s.StandardId,
        label: s.Standard,
      })),
    ])

    setDivisionOptions([
      { value: '', label: '-- All --' },
      ...standardList.flatMap((s) =>
        (s.Division || []).map((d) => ({
          value: d.DivisionId,
          label: d.Division,
        }))
      ),
    ])
  }, [rawStandards])

  const hasActiveFilter = filters.accYear || filters.standardId || filters.divisionId

  return (
    <div className="bg-white border-b border-gray-200 p-4 m-2 rounded">
      <div className="grid grid-cols-8 gap-2 items-end">

        <Dropdown
          label="Acc Year"
          value={filters.accYear}
          onChange={(val) => onFilterChange('accYear', val)}
          options={accYearOptions}
          placeholder="-- All --"
        />

        <Dropdown
          label="Class"
          value={filters.standardId}
          onChange={(val) => onFilterChange('standardId', val)}
          options={standardOptions}
          placeholder="-- All --"
        />

        <Dropdown
          label="Division"
          value={filters.divisionId}
          onChange={(val) => onFilterChange('divisionId', val)}
          options={divisionOptions}
          placeholder="-- All --"
        />

        {hasActiveFilter && (
          <div className="flex items-end">
            <button
              onClick={onClearFilters}
              className="flex-1 px-3 py-1.5 bg-gray-300 hover:bg-gray-400 text-gray-800 text-xs font-medium rounded transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}

      </div>
    </div>
  )
}

export default MaterialFilter