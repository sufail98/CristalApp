import React, { useEffect, useState, useMemo } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import Dropdown from '../../../Common/LayOut/Dropdown'
import TextInput from '../../../Common/LayOut/Textinput'

const BRANCH_ID = 1

const getTodayDate = () => new Date().toISOString().split('T')[0]

const ClassDiary = () => {
  const [diaries, setDiaries] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const {
    canAdd, canEdit, canDelete, canView, message,
    loading: permLoading, fetched: permFetched,
  } = usePermission('classDiary')

  // ── Filter State ──
  const [accYearOptions, setAccYearOptions] = useState([{ value: '', label: '-- All --' }])
  const [filters, setFilters] = useState({
    accYear: '',
    fromDate: getTodayDate(),
    toDate: getTodayDate(),
  })

  const userId = useSelector((state) => state.auth.userData.id)
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const navigate = useNavigate()
  const { t } = useTranslation()

  const diaryApp = apps.find((app) => app.url === '/noticeBoard')
  const menus = diaryApp?.menus || []

  /* ─── Fetch Diaries (POST) ─── */
  const fetchDiaries = async (currentFilters = filters) => {
    if (!selectedBranchId) return
    try {
      setLoading(true)
      const res = await axiosInstance.post(`/classdiary`, {
        branchId: selectedBranchId,
        accyear: currentFilters.accYear || '',
        fromDate: currentFilters.fromDate || '',
        toDate: currentFilters.toDate || '',
        userId,
      })

      let list = []
      if (Array.isArray(res?.data?.data)) list = res.data.data
      else if (Array.isArray(res?.data)) list = res.data
      else if (res?.data?.result) list = res.data.result

      console.log('API response:', res?.data)
      setDiaries(list)
    } catch (err) {
      console.error('Fetch Class Diary ERROR:', err?.response?.data || err)
      setDiaries([])
    } finally {
      setLoading(false)
    }
  }

  /* ─── Fetch AccYear Dropdown ─── */
  useEffect(() => {
    const fetchAccYears = async () => {
      try {
        const res = await axiosInstance.post(`/accyears`, { branchId: selectedBranchId, userId })
        const data = res?.data?.data || res?.data || []
        const years = Array.isArray(data) ? data : []

        setAccYearOptions([
          { value: '', label: '-- All --' },
          ...years.map((item) => ({
            value: item.AccYear || item.AccYearId,
            label: item.AccYear || item.name,
          })),
        ])

        const activeYear = years.find((item) => item.status === true)
        if (activeYear) {
          const activeVal = activeYear.AccYear || activeYear.AccYearId
          const updatedFilters = { ...filters, accYear: activeVal }
          setFilters(updatedFilters)
          fetchDiaries(updatedFilters)
        } else {
          fetchDiaries(filters)
        }
      } catch (err) {
        console.error('Failed to load acc years:', err)
        fetchDiaries(filters)
      }
    }

    fetchAccYears()
  }, [selectedBranchId])



  /* ─── Filter Handlers ─── */
  const handleFilterChange = (field, value) => {
    const updated = { ...filters, [field]: value }
    setFilters(updated)
    fetchDiaries(updated)
  }

  const handleClearFilters = () => {
    const cleared = { accYear: '', fromDate: getTodayDate(), toDate: getTodayDate() }
    setFilters(cleared)
    fetchDiaries(cleared)
  }

  /* ─── Delete ─── */
  const handleDelete = async (row) => {
    console.log('Delete row data:', row)
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Do you want to delete this Class Diary entry?',
      icon: 'warning',
      showCancelButton: true,
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-classdiary/${row.diaryId}`)
      showToast.success('Class Diary deleted successfully')
      await fetchDiaries()
    } catch (err) {
      console.error('Delete Class Diary ERROR:', err?.response?.data || err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  /* ─── Table ─── */
  /* ─── Helpers ─── */
  const stripHtml = (html) => {
    if (!html) return '-'
    const tmp = document.createElement('div')
    tmp.innerHTML = html
    return tmp.textContent || tmp.innerText || '-'
  }

  const formatDate = (value) => {
    if (!value) return '-'
    if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      const [d, m, y] = value.split('-')
      return `${d}-${new Date(`${y}-${m}-${d}`).toLocaleString('en-GB', { month: 'short' })}-${y}`
    }
    const d = new Date(value)
    if (isNaN(d)) return value
    return d
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      .replace(/ /g, '-')
  }

  /* ─── Table Data ─── */
  const tableData = diaries.map((item, index) => ({
    ...item,
    SNo: index + 1,
    diaryDate: formatDate(item.diaryDate),
    dueDate: formatDate(item.dueDate),
  }))

  const columns = [
    { key: 'SNo', label: 'Sl No', width: '80px' },
    {
      key: 'diaryTitle',
      label: 'Title',
      width: '150px',
      render: (value) => (
        <div
          className="line-clamp-2"
          dangerouslySetInnerHTML={{ __html: value || '-' }}
        />
      )
    },
    {
      key: 'diaryType',
      label: 'Type',
      width: '100px',
      render: (value) => (
        <div
          className="line-clamp-1"
          dangerouslySetInnerHTML={{ __html: value || '-' }}
        />
      )
    },
    { key: 'diaryDate', label: 'Diary Date', width: '150px' },
    { key: 'dueDate', label: 'Due Date', width: '150px' },
    { key: 'Standard', label: 'Standard', width: '130px' },
    { key: 'Division', label: 'Division', width: '130px' },
    { key: 'SubjectName', label: 'Subject', width: '130px' },
  ]

  const filteredData = useMemo(() => {
    if (!search) return tableData
    return tableData.filter(
      (row) =>
        row.diaryTitle?.toLowerCase().includes(search.toLowerCase()) ||
        row.diaryType?.toLowerCase().includes(search.toLowerCase()) ||
        row.Description?.toLowerCase().includes(search.toLowerCase()),
    )
  }, [tableData, search])

  /* ─── Permission guards ─── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) {
    return <NoAccess message={message.view} />
  }

  /* ─── UI ─── */
  return (
    <div className='overflow-auto'>
      <Navbar
        menus={menus}
        pageTitle={t('apps.noticeboard') || 'Notice Board'}
        subTitle={t('menus.classDiary.title') || 'Class Diary'}
        actionButtons={
          canAdd
            ? [{
              label: `${t('common.actions.new') || 'New'} (Ctrl+C)`,
              onClick: () => navigate('/noticeboard/class-diary/add'),
            }]
            : []
        }
        search={{
          placeholder: t('common.search') || 'Search...',
          value: search,
          onChange: setSearch,
        }}
      />

      {/* ── Filter Bar ── */}
      <div className="p-2 sm:p-3">
        <div className="bg-white border border-gray-200 rounded p-3 sm:p-4">

          {/*
            Mobile  (< sm)  : 1 column — each filter stacks vertically
            Tablet  (sm–lg) : 2 columns — pairs of filters side-by-side
            Desktop (≥ lg)  : 4 columns — all in one row (original layout)
          */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">

            <Dropdown
              label={t('common.accYear', 'Acc Year')}
              value={filters.accYear}
              onChange={(val) => handleFilterChange('accYear', val)}
              options={accYearOptions}
              placeholder="-- All --"
              disabled={loading}
            />

            <TextInput
              label={t('common.fromDate', 'From Date')}
              type="date"
              value={filters.fromDate}
              onChange={(e) => handleFilterChange('fromDate', e.target.value)}
              size="sm"
            />

            <TextInput
              label={t('common.toDate', 'To Date')}
              type="date"
              value={filters.toDate}
              onChange={(e) => handleFilterChange('toDate', e.target.value)}
              size="sm"
            />

            {/* Clear button — full-width on mobile, auto on larger screens */}
            <button
              onClick={handleClearFilters}
              disabled={loading}
              className="w-full sm:w-auto px-3 py-1.5 bg-gray-300 hover:bg-gray-400
                         text-gray-800 text-xs font-medium rounded transition-colors
                         disabled:opacity-50 self-end"
            >
              {t('common.clearFilter', 'Clear Filters')}
            </button>

          </div>
        </div>
      </div>

      {/* ── Table — horizontally scrollable on small screens ── */}
      <div className="px-2 sm:px-0 overflow-x-auto">
        <div className="min-w-[640px]">   {/* prevents columns from collapsing below a readable width */}
          <ContentTable
            columns={columns}
            data={filteredData}
            loading={loading}
            actions={[
              ...(canEdit
                ? [{
                  label: <FaEdit size={16} />,
                  className: 'text-yellow-600 hover:text-yellow-800',
                  onClick: (row) =>
                    navigate(`/noticeboard/class-diary/edit/${row.classDiaryId || row.diaryId}`),
                  title: 'Edit',
                }]
                : []),
              ...(canDelete
                ? [{
                  label: <FaTrash size={16} />,
                  className: 'text-red-600 hover:text-red-800',
                  onClick: handleDelete,
                  title: 'Delete',
                }]
                : []),
            ]}
            emptyMessage={t('menus.classDiary.empty') || 'No Class Diary entries found'}
          />
        </div>
      </div>
    </div>
  )
}

export default ClassDiary