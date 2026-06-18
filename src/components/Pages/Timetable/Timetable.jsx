// src/components/pages/timetable/Timetable.jsx
import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../Common/LayOut/ContentTable'
import Navbar from '../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash, FaEye } from 'react-icons/fa'
import { apps } from '../../../utils/menuData'
import { useNavigate } from 'react-router-dom'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'

const BRANCH_ID = 1

const Timetable = () => {
  const navigate = useNavigate()

  // Data State
  const [timetables, setTimetables] = useState([])
  const [academicYears, setAcademicYears] = useState([])
  const [standards, setStandards] = useState([])
  const [divisions, setDivisions] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Filter State
  const [filters, setFilters] = useState({
    AccYear: '',
    StandardId: '',
    DivisionId: '',
  })

  // Redux State
  const userId = useSelector((state) => state.auth.userData.id)
  const selectedBranchId = useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const { t } = useTranslation()

  // Menu Configuration
  const masterApp = apps.find((app) => app.url === '/Master' || app.url === '/master')
  const menus = masterApp?.menus || []

  // Permission flags
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('timetable')

  /* ================= API CALLS ================= */
const fetchTimetables = async () => {
  if (!selectedBranchId) return
  try {
    setLoading(true)

    // Step 1 — fetch dropdowns first
    const [yearRes, stdRes, divRes] = await Promise.all([
      axiosInstance.post(`/accyears`, { branchId: selectedBranchId, userId }),
      axiosInstance.post(`/standards`, { branchId: selectedBranchId, userId }),
      axiosInstance.post(`/divisions`, { branchId: selectedBranchId, userId }),
    ])

    const years = yearRes?.data?.data || yearRes?.data || []
    setAcademicYears(years)
    setStandards(stdRes?.data?.data || stdRes?.data || [])
    setDivisions(divRes?.data?.data || divRes?.data || [])

    // Step 2 — resolve active year
    const activeYear =
      years.find(
        (y) =>
          y.IsActive === true || y.IsActive === 1 ||
          y.isActive === true || y.isActive === 1 ||
          y.status === true || y.status === 1
      ) || years[0]

    const accyear = activeYear?.AccYear || ''
    if (activeYear) {
      setFilters((prev) => ({ ...prev, AccYear: accyear }))
    }

    // Step 3 — fetch ALL timetables using /timetables-by-year
   const ttRes = await axiosInstance.post('/gettimetableby-accyear', {
  AccYear:    accyear,           // "2026-2027"
  StandardId: null,              // null on page load
  DivisionId: null,              // null on page load
  branchId:   selectedBranchId,  // 1
  userId,                        // 1
})

setTimetables(ttRes?.data || [])

  } catch (err) {
    console.error('Fetch timetables failed:', err)
    showToast.error(t('menus.timetable.toast.error') || 'Failed to fetch data')
  } finally {
    setLoading(false)
  }
}

  useEffect(() => {
    fetchTimetables()
  }, [selectedBranchId])

  /* ================= KEYBOARD SHORTCUT — Ctrl+C to Add ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        const selectedText = window.getSelection()?.toString()
        if (selectedText && selectedText.length > 0) return

        const activeElement = document.activeElement
        const isInputField =
          activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA'
        if (isInputField) {
          const { selectionStart, selectionEnd } = activeElement
          if (selectionStart !== selectionEnd) return
        }

        e.preventDefault()
        e.stopPropagation()
        navigate('/timetable/add')
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [navigate])

  /* ================= NAVIGATION HANDLERS ================= */

  const goToAdd = () => navigate('/timetable/add')

  const goToEdit = (row) =>
    navigate(`/timetable/edit/${row.timeTableMasterId || row.id}`, {
      state: { mode: 'edit', row },
    })

  const goToView = (row) =>
    navigate(`/timetable/view/${row.timeTableMasterId || row.id}`, {
      state: { mode: 'view', row },
    })

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title') || 'Are you sure?',
      text: t('menus.timetable.confirm.delete') || 'Delete this timetable?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete') || 'Delete',
      cancelButtonText: t('common.actions.cancel') || 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.timeTableMasterId || row.id
      await axiosInstance.get(`/delete-timetable/${id}`)
      showToast.success(t('menus.timetable.toast.deleted') || 'Deleted successfully')
      await fetchTimetables()
    } catch (err) {
      console.error('Delete failed:', err)
      const errorMessage = err.response?.data?.message
      const finalMessage = errorMessage?.toLowerCase().includes('foreign key violation')
        ? t('common.errors.foreignKey') || 'Cannot delete: This record is linked to other data'
        : errorMessage || t('menus.timetable.toast.error') || 'Delete failed'
      showToast.error(finalMessage)
    } finally {
      setLoading(false)
    }
  }

  /* ================= FILTER HANDLERS ================= */

 const handleFilterChange = async (field, value) => {
  const updated = { ...filters, [field]: value }
  setFilters(updated)

  try {
    setLoading(true)
    const ttRes = await axiosInstance.post('/gettimetableby-accyear', {
      AccYear: updated.AccYear || '',
      StandardId: updated.StandardId ? parseInt(updated.StandardId) : null,  // ← changed
      DivisionId: updated.DivisionId ? parseInt(updated.DivisionId) : null,  // ← changed
      branchId: selectedBranchId,
      userId,
    })
    setTimetables(ttRes?.data || [])
  } catch (err) {
    console.error('Filter timetables failed:', err)
  } finally {
    setLoading(false)
  }
}

const handleReset = async () => {
  const cleared = { AccYear: '', StandardId: '', DivisionId: '' }
  setFilters(cleared)

  try {
    setLoading(true)
    const ttRes = await axiosInstance.post('/gettimetableby-accyear', {
      AccYear: '',
      StandardId: null,   // ← already null, no change needed here
      DivisionId: null,   // ← already null, no change needed here
      branchId: selectedBranchId,
      userId,
    })
    setTimetables(ttRes?.data || [])
  } catch (err) {
    console.error('Reset timetables failed:', err)
  } finally {
    setLoading(false)
  }
}

  /* ================= SEARCH & FILTER ================= */

  const selectedStandardLabel = useMemo(() => {
    if (!filters.StandardId) return ''
    const found = standards.find((s) => String(s.StandardId) === String(filters.StandardId))
    return found?.Standard || ''
  }, [filters.StandardId, standards])

  const selectedDivisionLabel = useMemo(() => {
    if (!filters.DivisionId) return ''
    const found = divisions.find((d) => String(d.DivisionId) === String(filters.DivisionId))
    return found?.Division || ''
  }, [filters.DivisionId, divisions])

  const filteredTimetables = useMemo(() => {
    return timetables
      .filter((item) => {
        const searchLower = search.toLowerCase()
        const matchesSearch =
          !search ||
          item.Standard?.toLowerCase().includes(searchLower) ||
          item.Division?.toLowerCase().includes(searchLower) ||
          item.AccYear?.toLowerCase().includes(searchLower)

        const matchesYear =
          !filters.AccYear ||
          String(item.AccYear).toLowerCase() === String(filters.AccYear).toLowerCase()

        let matchesStandard = true
        if (filters.StandardId) {
          const matchById =
            item.StandardId != null && String(item.StandardId) === String(filters.StandardId)
          const matchByLabel =
            selectedStandardLabel &&
            String(item.Standard).toLowerCase() === selectedStandardLabel.toLowerCase()
          matchesStandard = matchById || matchByLabel
        }

        let matchesDivision = true
        if (filters.DivisionId) {
          const matchById =
            item.DivisionId != null && String(item.DivisionId) === String(filters.DivisionId)
          const matchByLabel =
            selectedDivisionLabel &&
            String(item.Division).toLowerCase() === selectedDivisionLabel.toLowerCase()
          matchesDivision = matchById || matchByLabel
        }

        return matchesSearch && matchesYear && matchesStandard && matchesDivision
      })
      .map((item, index) => ({ ...item, SNo: index + 1 }))
  }, [timetables, search, filters, selectedStandardLabel, selectedDivisionLabel])

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo') || 'Sl No', width: '80px' },
    { key: 'AccYear', label: t('menus.timetable.table.accYear') || 'Academic Year', width: '150px' },
    { key: 'StandardName', label: t('menus.timetable.table.standard') || 'Standard', width: '100px' },
    { key: 'DivisionName', label: t('menus.timetable.table.division') || 'Division', width: '100px' },
  ]

const actions = [
  ...(canView ? [{
    label: <FaEye size={16} />,
    className: 'text-blue-600 hover:text-blue-800',
    onClick: goToView,
  }] : []),
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: goToEdit,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
  }] : []),
]

  /* ================= RENDER ================= */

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
        pageTitle={t('apps.timetable') || 'Master'}
        subTitle={t('menus.timetable.title') || 'Timetable'}
        actionButtons={canAdd ? [{
          label: `${t('common.actions.new') || 'New'} (Ctrl+C)`,
          onClick: goToAdd,
        }] : []}
        search={{
          placeholder: t('common.search') || 'Search...',
          value: search,
          onChange: setSearch,
        }}
      />

      {/* Filter Section */}
      <div className="p-4 bg-white m-1 rounded shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Academic Year Filter */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('menus.timetable.filter.accYear') || 'Academic Year'}
            </label>
            <select
              className="border border-gray-300 p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.AccYear}
              onChange={(e) => handleFilterChange('AccYear', e.target.value)}
              disabled={loading}
            >
              <option value="">{t('menus.timetable.filter.allaccYear') || 'All Years'}</option>
              {academicYears.map((y) => (
                <option key={y.AccYearId} value={y.AccYear}>
                  {y.AccYear}
                </option>
              ))}
            </select>
          </div>

          {/* Standard Filter */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('menus.timetable.filter.standard') || 'Standard'}
            </label>
            <select
              className="border border-gray-300 p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.StandardId}
              onChange={(e) => handleFilterChange('StandardId', e.target.value)}
              disabled={loading}
            >
              <option value="">{t('menus.timetable.filter.allstandard') || 'All Standards'}</option>
              {standards.map((s) => (
                <option key={s.StandardId} value={s.StandardId}>
                  {s.Standard}
                </option>
              ))}
            </select>
          </div>

          {/* Division Filter */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('menus.timetable.filter.division') || 'Division'}
            </label>
            <select
              className="border border-gray-300 p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.DivisionId}
              onChange={(e) => handleFilterChange('DivisionId', e.target.value)}
              disabled={loading}
            >
              <option value="">{t('menus.timetable.filter.alldivision') || 'All Divisions'}</option>
              {divisions.map((d) => (
                <option key={d.DivisionId} value={d.DivisionId}>
                  {d.Division}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Button */}
          <div className="flex items-end">
            <button
              onClick={handleReset}
              disabled={loading}
              className="w-full bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600 disabled:bg-gray-400 font-medium text-sm"
            >
              {t('common.reset') || 'Reset'}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="space-y-0">
        <ContentTable
          columns={columns}
          data={filteredTimetables}
          actions={actions}
          loading={loading}
          emptyMessage={t('menus.timetable.empty') || 'No timetables found'}
        />
      </div>
    </>
  )
}

export default Timetable