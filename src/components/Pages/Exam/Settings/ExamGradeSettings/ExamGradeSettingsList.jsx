import React, { useEffect, useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import Navbar from '../../../../Common/Navbar'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../../utils/axiosConfig'
import Swal from 'sweetalert2'
import { showToast } from '../../../../../utils/toast'
import { FaEdit, FaTrash, FaSearch } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1
const ALL_VALUE = 'ALL'

/* ================= COMPACT SELECT COMPONENT ================= */

const CompactSelect = ({
  value,
  onChange,
  options = [],
  placeholder = 'Select',
  error,
  disabled,
  searchable = false,
  onClear,
  clearValue,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) {
        setIsOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    if (isOpen && searchable && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen, searchable])

  const selected = options.find((o) => String(o.value) === String(value))
  const showClear =
    onClear &&
    value !== undefined &&
    value !== null &&
    String(value) !== String(clearValue)

  const filtered =
    searchable && search
      ? options.filter((o) =>
          o.label.toLowerCase().includes(search.toLowerCase())
        )
      : options

  return (
    <div ref={ref} className="relative">
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full border rounded px-3 py-2 text-sm flex justify-between items-center cursor-pointer
          ${error ? 'border-red-500' : 'border-gray-300'}
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
      >
        <span className={selected ? 'text-gray-900' : 'text-gray-400'}>
          {selected ? selected.label : placeholder}
        </span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {showClear && (
            <span
              onClick={(e) => {
                e.stopPropagation()
                onClear()
                setIsOpen(false)
                setSearch('')
              }}
              className="w-4 h-4 flex items-center justify-center rounded-full bg-gray-300 hover:bg-red-400 hover:text-white text-gray-600 text-xs leading-none cursor-pointer transition-colors"
              title="Clear selection"
            >
              ✕
            </span>
          )}
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="absolute z-[999] w-full bg-white border border-gray-300 rounded mt-1 shadow-lg">
          {searchable && (
            <div className="p-2 border-b border-gray-200">
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="Search..."
                className="w-full border border-gray-300 rounded px-2 py-1 text-sm outline-none focus:border-blue-400"
              />
            </div>
          )}
          <div className="max-h-[200px] overflow-y-auto">
            {filtered.length > 0 ? (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value)
                    setIsOpen(false)
                    setSearch('')
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer hover:bg-blue-50
                    ${String(opt.value) === String(value) ? 'bg-blue-100 font-medium' : ''}
                    ${opt.isAll ? 'font-semibold text-blue-600 border-b border-gray-100' : ''}`}
                >
                  {opt.label}
                </div>
              ))
            ) : (
              <div className="px-3 py-2 text-sm text-gray-500">
                No options found
              </div>
            )}
          </div>
        </div>
      )}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  )
}

/* ================= EXAM GRADE SETTINGS LIST ================= */

const ExamGradeSettingsList = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const [gradeSettings, setGradeSettings] = useState([])
  const [gradePlans, setGradePlans] = useState([])
  const [loading, setLoading] = useState(false)
  const [filterLoading, setFilterLoading] = useState(false)
  const [selectedGradePlan, setSelectedGradePlan] = useState(ALL_VALUE)

  const examApp = apps.find((app) => app.nameKey === 'apps.exam')
  const menus = examApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('gradesettings')

  /* ================= FETCH GRADE PLANS ================= */

  const fetchGradePlans = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get(`/exam-grade-plans/${BRANCH_ID}`)
      const data = res?.data?.data || res?.data || []
      setGradePlans(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch GradePlans ERROR:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchGradePlans()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ================= GENERATE ================= */

  const handleGenerate = async () => {
    try {
      setFilterLoading(true)
      const res = await axiosInstance.get(`/ExamGradeSettings/${BRANCH_ID}`)
      const data = res?.data?.data || res?.data || []
      const all = Array.isArray(data) ? data : []

      const filtered =
        selectedGradePlan === ALL_VALUE
          ? all
          : all.filter(
              (item) =>
                String(item.GradePlanId) === String(selectedGradePlan)
            )

      setGradeSettings(filtered)

      if (!filtered.length) {
        showToast.info(t('common.messages.noRecords'))
      } else {
        showToast.success(
          t('common.messages.found', { count: filtered.length })
        )
      }
    } catch (err) {
      console.error('Fetch ExamGradeSettings ERROR:', err)
      showToast.error(t('common.messages.error'))
      setGradeSettings([])
    } finally {
      setFilterLoading(false)
    }
  }

  /* ================= RESET ================= */

  const handleReset = () => {
    setSelectedGradePlan(ALL_VALUE)
    setGradeSettings([])
  }

  /* ================= NAVIGATION ================= */

  const handleAddNew = () => {
    navigate('/exam/settings/grade-settings/add')
  }

  const handleEdit = (row) => {
    navigate(`/exam/settings/grade-settings/edit/${row.GradeSettingId}`)
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      icon: 'warning',
      showCancelButton: true,
    })

    if (!result.isConfirmed) return

    try {
      setFilterLoading(true)
      await axiosInstance.get(`/delete-ExamGradeSettings/${row.GradeSettingId}`)
      showToast.success(
        t('common.messages.deleteSuccess', {
          item: t('menus.exam.gradesettings'),
        })
      )
      await handleGenerate()
    } catch (err) {
      console.error('Delete ExamGradeSettings ERROR:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setFilterLoading(false)
    }
  }

  /* ================= TABLE DATA ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo'), width: '40px' },
    {
      key: 'GradeSettingName',
      label: t('menus.exam.gradesettings'),
      width: '100px',
    },
    { key: 'Description', label: 'Description', width: '100px' },
    { key: 'GradePlanName', label: 'Grade Plan', width: '110px' },
    { key: 'GradePoint', label: 'Grade Point', width: '100px' },
    { key: 'PercentageMin', label: '% Min', width: '80px' },
    { key: 'PercentageMax', label: '% Max', width: '80px' },
    { key: 'Result', label: 'Result', width: '60px' },
    { key: 'statusText', label: t('common.table.status'), width: '100px' },
  ]

  const tableData = gradeSettings.map((item, index) => ({
    ...item,
    SNo: index + 1,
    PercentageMin:
      item.PercentageMin != null ? `${item.PercentageMin}%` : '',
    PercentageMax:
      item.PercentageMax != null ? `${item.PercentageMax}%` : '',
    statusText:
      item.Status === true || item.Status === 'true' || item.Status === 1
        ? t('common.status.active')
        : t('common.status.inactive'),
  }))

  /* ================= DROPDOWN OPTIONS ================= */

  const gradePlanOptions = [
    { value: ALL_VALUE, label: 'All Grade Plans', isAll: true },
    ...gradePlans.map((gp) => ({
      value: gp.GradePlanId,
      label: gp.GradePlanName,
    })),
  ]

  /* ================= UI ================= */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.exam')}
        subTitle={t('menus.exam.gradesettings')}
        actionButtons={canAdd ? [
          { label: t('common.actions.new'), onClick: handleAddNew },
        ] : []}
      />

      <div className="p-3">
        {/* ── FILTER SECTION ── */}
        <div className="bg-white rounded-lg shadow-md px-4 py-3 mb-2">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Grade Plan Dropdown */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Grade Plan
              </label>
              <CompactSelect
                value={selectedGradePlan}
                onChange={(value) => setSelectedGradePlan(value)}
                options={gradePlanOptions}
                placeholder="All Grade Plans"
                searchable={true}
                onClear={() => setSelectedGradePlan(ALL_VALUE)}
                clearValue={ALL_VALUE}
                disabled={loading}
              />
            </div>

            {/* Generate + Reset Buttons */}
            <div className="flex items-end gap-2">
              <button
                onClick={handleGenerate}
                disabled={filterLoading || loading}
                className="flex-1 bg-primary text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center gap-2 font-medium"
              >
                <FaSearch size={14} />
                Generate
              </button>

              <button
                onClick={handleReset}
                disabled={filterLoading || loading}
                className="flex-1 bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600 disabled:bg-gray-400 font-medium"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* ── TABLE SECTION ── */}
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <ContentTable
            columns={columns}
            data={tableData}
            defaultVisibleColumns={[
              'SNo',
              'GradeSettingName',
              'Description',
              'GradePoint',
              'PercentageMin',
              'PercentageMax',
              'GradePlanName',
              'Result',
            ]}
            actions={[
              ...(canEdit ? [{
                label: <FaEdit size={16} />,
                className: 'text-yellow-600 hover:text-yellow-800',
                onClick: handleEdit,
              }] : []),
              ...(canDelete ? [{
                label: <FaTrash size={16} />,
                className: 'text-red-600 hover:text-red-800',
                onClick: handleDelete,
              }] : []),
            ]}
            loading={filterLoading || loading}
            emptyMessage={
              gradeSettings.length === 0
                ? "Click 'Generate' to view exam grade settings"
                : t('common.actions.empty')
            }
          />
        </div>
      </div>
    </>
  )
}

export default ExamGradeSettingsList
