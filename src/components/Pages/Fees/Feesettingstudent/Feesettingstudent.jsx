import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import ContentTable from '../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import FeeSettingStudentFilter from './Feesettingstudentfilter'
const BASE_ROUTE = '/fees/master/individual-fee-settings'
const BRANCH_ID  = 1

const IndividualFeeSettings = () => {
  const { t }    = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const userId   = useSelector((state) => state.auth.userData?.id)

  const {
    canAdd, canEdit, canDelete, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('individualfeesettings')

  const feesApp = apps.find((app) => app.url === '/fees')
  const menus   = feesApp?.menus || []

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [search,  setSearch]  = useState('')

  const today = new Date().toISOString().split('T')[0]

const [filters, setFilters] = useState({
  accyear:    '',
  standardId: '',
  divisionId: '',
  admno:      '',
  name:       '',
  fromdate:   today,
  todate:     today,
})

  /* ── Permission guards ── */
  if (!permFetched || permLoading)
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )

  if (!canView) return <NoAccess message={message.view} />

  /* ================= FETCH ================= */
  const fetchRecords = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/feesettingstudents', {
        branchId:   BRANCH_ID,
        accyear:    filters.accyear    || null,
        fromdate:   filters.fromdate   || null,
        todate:     filters.todate     || null,
        admno:      filters.admno      || null,
        standardId: filters.standardId || null,
        divisionId: filters.divisionId || null,
        name:       filters.name       || null,
        userId:     String(userId || '1'),
      })
      setRecords(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch individual fee settings failed:', err)
      showToast.error('Failed to load individual fee settings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRecords() }, [])
useEffect(() => { fetchRecords() }, [location.key])

  /* ================= DELETE ================= */
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'This individual fee setting will be deleted.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.StudentFeeSettingId || row.studentFeeSettingId || row.id
      await axiosInstance.get(`/feesettingstudent-delete/${id}`)
      showToast.success('Deleted successfully')
      fetchRecords()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  /* ================= LOCAL SEARCH ================= */
  const filtered = records.filter((item) => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      item.Name?.toLowerCase().includes(q)       ||
      item.Admno?.toLowerCase().includes(q)      ||
      item.AccYear?.toLowerCase().includes(q)    ||
      item.Standard?.toString().includes(q)      ||
      item.Division?.toLowerCase().includes(q)   ||
      item.FeeMonth?.toLowerCase().includes(q)   ||
      item.ledgerName?.toLowerCase().includes(q) ||
      item.Amount?.toString().includes(q)
    )
  })

  /* ================= FILTER HANDLERS ================= */
  const handleFilterChange = (field, value) =>
    setFilters((prev) => ({ ...prev, [field]: value }))

  const handleClearFilters = () =>
    setFilters({ accyear: '', standardId: '', divisionId: '', admno: '', name: '', fromdate: '', todate: '' })

  /* ================= COLUMNS ================= */
  const columns = [
    { key: 'SNo',       label: 'S.No',       align: 'left',   width: '60px'  },
    { key: 'AccYear',   label: 'Acc Year',   align: 'left',   width: '110px' },
    { key: 'Admno',     label: 'Adm No',     align: 'left',   width: '100px' },
    { key: 'Name',      label: 'Student',    align: 'left'                   },
    { key: 'Standard',  label: 'Class',      align: 'center', width: '80px'  },
    { key: 'Division',  label: 'Division',   align: 'center', width: '90px'  },
    { key: 'FeeMonth',  label: 'Fee Month',  align: 'center', width: '110px' },
    { key: 'ledgerName',label: 'Fee Head',   align: 'left'                   },
    { key: 'taxName',   label: 'Tax',        align: 'left',   width: '100px' },
    {
      key: 'Amount',
      label: 'Amount',
      align: 'right',
      width: '100px',
      render: (v) => `₹ ${Number(v || 0).toFixed(2)}`,
    },
    {
      key: 'Date',
      label: 'Date',
      align: 'center',
      width: '110px',
      render: (v) => v ? v.split('T')[0] : '—',
    },
    {
      key: 'Status',
      label: 'Status',
      align: 'center',
      width: '80px',
      render: (v) =>
        v ? (
          <span className="px-2 py-1 text-xs font-semibold text-green-800 bg-green-200 rounded">Active</span>
        ) : (
          <span className="px-2 py-1 text-xs font-semibold text-red-800 bg-red-200 rounded">Inactive</span>
        ),
    },

    /* hidden-by-default columns */
    { key: 'taxType',   label: 'Tax Type',   align: 'center', width: '100px' },
    { key: 'Narration', label: 'Narration',  align: 'left'                   },
  ]

  const defaultVisibleColumns = [
    'SNo', 'AccYear', 'Admno', 'Name', 'Standard', 'Division',
    'FeeMonth', 'ledgerName', 'taxName', 'Amount', 'Date', 'Status',
  ]

  /* ================= ACTIONS ================= */
  const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: (row) => {
        const id = row.StudentFeeSettingId || row.studentFeeSettingId || row.id
        navigate(`${BASE_ROUTE}/edit/${id}`, {
          state: { menus, recordData: row },
        })
      },
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
    }] : []),
  ]

  /* ================= RENDER ================= */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Fees"
        subTitle="Individual Fee Settings"
        actionButtons={canAdd ? [{
          label: 'New',
          onClick: () => navigate(`${BASE_ROUTE}/add`, { state: { menus } }),
        }] : []}
        search={{
          placeholder: 'Search…',
          value: search,
          onChange: setSearch,
        }}
      />

<FeeSettingStudentFilter
  filters={filters}
  onFilterChange={handleFilterChange}
  onSearch={fetchRecords}
  onClearFilters={handleClearFilters}
  loading={loading}
/>

      <div>
        <ContentTable
          columns={columns}
          data={filtered}
          actions={actions}
          loading={loading}
          maxHeight="70vh"
          defaultVisibleColumns={defaultVisibleColumns}
          emptyMessage="No individual fee settings found"
        />
      </div>
    </>
  )
}

export default IndividualFeeSettings