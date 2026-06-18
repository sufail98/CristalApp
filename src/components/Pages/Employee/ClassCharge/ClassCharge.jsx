import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import SearchableSelect from '../../../Common/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash, FaSearch } from 'react-icons/fa'
import { useTranslation } from 'react-i18next'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

const ALL_VALUE = 'ALL'

const ClassCharge = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()

  // Menu Configuration — adjust the app URL to match your menuData
  const chargeApp = apps.find((app) => app.url === '/master')
  const menus = chargeApp?.menus || []

  // Permission flags
 const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('classCharge')

  // Data State
  const [allClassCharges, setAllClassCharges] = useState([])
  const [loading, setLoading] = useState(false)
  const [dataLoaded, setDataLoaded] = useState(false)
  const [search, setSearch] = useState('')

  // Dropdown data
  const [academicYears, setAcademicYears] = useState([])
  const [standards, setStandards] = useState([])
    const userId = useSelector((state) => state.auth.userData?.id);
    const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  // Filters
  const [filters, setFilters] = useState({
    AccYear: '',
    StandardId: ALL_VALUE,
  })
  const [appliedFilters, setAppliedFilters] = useState(null)
  const [errors, setErrors] = useState({})

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
    if (!branchId) return
    try {
      const [yearRes, stdRes] = await Promise.all([
        axiosInstance.post('/accyears', {branchId: branchId,userId: null,}),
        axiosInstance.post('/standards', {branchId: branchId,userId: null,}),
      ])

      const safe = (r) => {
        const d = r?.data?.data || r?.data || []
        return Array.isArray(d) ? d : []
      }

      const years = safe(yearRes)
      const stds = safe(stdRes)

      setAcademicYears(years)
      setStandards(stds)

      // Auto-select active academic year
     if (years.length > 0) {
  const activeYear = years.find((y) => y.status === true) || years[0]
  setFilters((prev) => ({ ...prev, AccYear: activeYear.AccYear }))
  setAppliedFilters({ AccYear: activeYear.AccYear, StandardId: ALL_VALUE }) // ✅ ADD THIS
}
    } catch (err) {
      console.error('Dropdown fetch error:', err?.response?.data || err)
      showToast.error('Failed to load dropdown options')
    }
  }

  /* ================= FETCH ALL DATA (ONCE) ================= */
    const { accYears } = useSelector((state) => state.accYear)
      const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]


  const fetchAllClassCharges = async () => {
    if (!branchId) return
    try {
      setLoading(true)

      const res = await axiosInstance.post('/classcharges', {
            branchId: branchId,
            accyear: activeYear?.AccYear,
            userId: null,
          })
      const data = res?.data?.data || res?.data || []
      setAllClassCharges(Array.isArray(data) ? data : [])
      setDataLoaded(true)
    } catch (err) {
      console.error('Fetch ERROR:', err?.response?.data || err)
      showToast.error('Failed to fetch class charges')
      setAllClassCharges([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (branchId) {
      fetchDropdowns()
      fetchAllClassCharges()
    }
  }, [branchId])

  /* ================= CLIENT-SIDE FILTERING ================= */

 const filteredClassCharges = useMemo(() => {
  // REMOVE: if (!appliedFilters) return []
  const active = appliedFilters || { AccYear: '', StandardId: ALL_VALUE } // ✅
  return allClassCharges.filter((item) => {
    if (active.AccYear && item.AccYear !== active.AccYear) return false
    if (active.StandardId !== ALL_VALUE && String(item.StandardId) !== String(active.StandardId))
      return false
    return true
  })
}, [allClassCharges, appliedFilters])

  // Text search within filtered results
  const searchedData = useMemo(() => {
    if (!search) return filteredClassCharges
    const q = search.toLowerCase()
    return filteredClassCharges.filter(
      (row) =>
        row.EmployeeName?.toLowerCase().includes(q) ||
        row.StandardName?.toLowerCase().includes(q) ||
        row.DivisionName?.toLowerCase().includes(q) ||
        row.Remark?.toLowerCase().includes(q)
    )
  }, [filteredClassCharges, search])

  /* ================= FILTER HANDLERS ================= */

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const handleShow = () => {
    if (!filters.AccYear) {
      setErrors({ AccYear: 'Please select an Academic Year' })
      return
    }
    setErrors({})
    setAppliedFilters({ ...filters })
  }

  const handleReset = () => {
    const latestYear =
      academicYears.find((y) => y.status === true)?.AccYear ||
      academicYears[0]?.AccYear ||
      ''
    setFilters({ AccYear: latestYear, StandardId: ALL_VALUE })
    setAppliedFilters(null)
    setErrors({})
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this Class Charge?',
      icon: 'warning',
      showCancelButton: true,
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-classcharge/${row.ClassChargeId}`)
      showToast.success('Deleted Successfully')
      setAllClassCharges((prev) =>
        prev.filter((item) => item.ClassChargeId !== row.ClassChargeId)
      )
    } catch (err) {
      console.error('Delete ERROR:', err?.response?.data || err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  /* ================= TABLE CONFIG ================= */

 const tableData = searchedData.map((item, index) => ({
  ...item,
  SNo: index + 1,
  Status: item.Status ? 'Active' : 'Inactive',
}))

  const columns = [
    { key: 'SNo', label: 'Sl No', width: '80px' },
    { key: 'AccYear', label: 'Academic Year', width: '150px' },
    { key: 'EmployeeName', label: 'Class Teacher', width: '200px' },
    { key: 'StandardName', label: 'Standard', width: '120px' },
    { key: 'DivisionName', label: 'Division', width: '120px' },
    { key: 'Remark', label: 'Remark', width: '150px' },
    { key: 'Status', label: 'Status', width: '80px' },
  ]

  /* ================= DROPDOWN OPTIONS ================= */

  const academicYearOptions = academicYears.map((y) => ({
    value: y.AccYear,
    label: y.AccYear,
  }))

  const standardOptions = [
    { value: ALL_VALUE, label: 'All Standards' },
    ...standards.map((s) => ({ value: s.StandardId, label: s.Standard })),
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
        pageTitle={t('apps.employees') || 'Master'}
        subTitle="Class Charge"
        actionButtons={
          canAdd
            ? [
                {
                  label: `${t('common.actions.new') || 'New'} (Ctrl+C)`,
                  onClick: () => navigate('/admission/registration/class-charge/new'),
                },
              ]
            : []
        }
        search={{
          placeholder: t('common.search') || 'Search...',
          value: search,
          onChange: setSearch,
        }}
      />

      {/* ── FILTER SECTION ── */}
      <div className="px-4 py-3">
        <div className="bg-white rounded-lg shadow-md px-6 py-4 mb-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Filters</h2>
            {appliedFilters && dataLoaded && (
              <span className="text-sm text-gray-500">
                Showing{' '}
                <span className="font-semibold text-blue-600">
                  {filteredClassCharges.length}
                </span>{' '}
                of{' '}
                <span className="font-semibold">{allClassCharges.length}</span>{' '}
                records
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            {/* Academic Year */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Academic Year <span className="text-red-500">*</span>
              </label>
              <SearchableSelect
                value={filters.AccYear}
                onChange={(val) => handleFilterChange('AccYear', val)}
                options={academicYearOptions}
                placeholder="Select Year"
              />
              {errors.AccYear && (
                <p className="text-red-500 text-xs mt-1">{errors.AccYear}</p>
              )}
            </div>

            {/* Standard */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Standard
              </label>
              <SearchableSelect
                value={filters.StandardId}
                onChange={(val) => handleFilterChange('StandardId', val)}
                options={standardOptions}
                placeholder="All Standards"
              />
            </div>

            {/* Buttons */}
            <div className="flex items-end gap-2">
              <button
                onClick={handleShow}
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded
                           hover:bg-blue-700 disabled:bg-gray-400
                           flex items-center justify-center gap-2 font-medium text-sm"
              >
                <FaSearch size={13} />
                {loading ? 'Loading...' : 'Show'}
              </button>
              <button
                onClick={handleReset}
                disabled={loading}
                className="flex-1 bg-gray-500 text-white py-2 px-4 rounded
                           hover:bg-gray-600 disabled:bg-gray-400 font-medium text-sm"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── TABLE ── */}
      <div className="space-y-0">
        <ContentTable
          columns={columns}
          data={tableData}
          loading={loading}
          actions={[
            ...(canEdit
              ? [
                  {
                    label: <FaEdit size={16} />,
                    className: 'text-yellow-600 hover:text-yellow-800',
                    onClick: (row) =>
                      navigate(`/admission/registration/class-charge/edit/${row.ClassChargeId}`),
                    title: 'Edit',
                  },
                ]
              : []),
            ...(canDelete
              ? [
                  {
                    label: <FaTrash size={16} />,
                    className: 'text-red-600 hover:text-red-800',
                    onClick: handleDelete,
                    title: 'Delete',
                  },
                ]
              : []),
          ]}
          emptyMessage={
            !appliedFilters
            
              ? 'Please select filters and click Show'
              : 'No records match the selected filters'
          }
        />
      </div>
    </>
  )
}

export default ClassCharge