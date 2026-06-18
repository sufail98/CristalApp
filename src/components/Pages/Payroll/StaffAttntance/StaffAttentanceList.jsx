import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import NoAccess from '../../../Common/NoAccess'
import { useDispatch, useSelector } from 'react-redux'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import apps from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'

const StaffAttendanceList = () => {
  // Data State
  const [attendances, setAttendances] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData?.id)
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1)

  // Filter State
  const [filters, setFilters] = useState({
    status: '',
  })

  // Permission flags
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('staffattendance')

  const navigate = useNavigate()
  const { t } = useTranslation()

  // Menu Configuration
  const payrollApp = apps.find((app) => app.url === '/Payroll' || app.url === '/payroll')
  const menus = payrollApp?.menus || []

  /* ================= API CALLS ================= */

  const fetchAttendances = async () => {
    if (!branchId || !userId) return
    try {
      setLoading(true)
      const res = await axiosInstance.post('/getall-staffattendencemaster', {
        branchId: branchId,
        userId: String(userId),
      })

      const data = res?.data?.data || res?.data || []
      setAttendances(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch Staff Attendance ERROR:', err?.response?.data || err)
      showToast.error(t('staffattendance.toast.fetchError') || 'Failed to fetch attendance records')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (branchId && userId) {
      fetchAttendances()
    }
  }, [branchId, userId])

  /* ================= KEYBOARD SHORTCUTS ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+C - Create New
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        const selectedText = window.getSelection()?.toString()
        if (selectedText && selectedText.length > 0) return

        const activeElement = document.activeElement
        const isInputField = activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA'

        if (isInputField) {
          const { selectionStart, selectionEnd } = activeElement
          if (selectionStart !== selectionEnd) return
        }

        e.preventDefault()
        e.stopPropagation()

        if (!canAdd) return
        handleAdd()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [canAdd])

  /* ================= HANDLERS ================= */

  const handleAdd = () => {
    navigate('/payroll/registration/staff-attentance')
  }

  const handleEdit = (row) => {
    const attendanceId = row.attendanceMasterId || row.id || row.AttendanceId
    navigate(`/payroll/registration/staff-attentance/edit/${attendanceId}`, {
      state: { attendanceData: row },
    })
  }

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title') || 'Are you sure?',
      text: t('staffattendance.confirm.delete') || 'Delete this Staff Attendance record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete') || 'Delete',
      cancelButtonText: t('common.actions.cancel') || 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const attendanceId = row.attendanceMasterId || row.id || row.AttendanceId

      if (!attendanceId) {
        showToast.error(t('staffattendance.toast.notFound') || 'Attendance ID not found')
        return
      }

      await axiosInstance.get(`/delete-staffattendencemaster/${attendanceId}`)
      showToast.success(t('staffattendance.toast.deleted') || 'Deleted Successfully')
      await fetchAttendances()
    } catch (err) {
      console.error('Delete ERROR:', err?.response?.data || err)
      const errorMessage = err.response?.data?.message
      const finalMessage = errorMessage?.toLowerCase().includes('foreign key violation')
        ? 'Cannot delete: This record is linked to other data'
        : errorMessage || t('staffattendance.toast.error') || 'Delete failed'
      showToast.error(finalMessage)
    } finally {
      setLoading(false)
    }
  }

  /* ================= FILTER HANDLERS ================= */

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const handleReset = () => {
    setFilters({ status: '' })
  }

  /* ================= HELPER FUNCTIONS ================= */

  const formatDate = (dateValue) => {
    if (!dateValue) return '-'
    try {
      const date = new Date(dateValue)
      if (isNaN(date.getTime())) return '-'
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    } catch (_) {
      return '-'
    }
  }

  const getEmployeeNames = (details) => {
    if (!details || details.length === 0) return '-'
    return details.map((d) => d.employeeName).join(', ')
  }

  const formatCreatedDate = (dateValue) => {
    if (!dateValue) return '-'
    try {
      const date = new Date(dateValue)
      if (isNaN(date.getTime())) return '-'
      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch (_) {
      return '-'
    }
  }

  /* ================= SEARCH & FILTER ================= */

  const filteredAttendances = useMemo(() => {
    return attendances
      .filter((item) => {
        // Search filter
        if (search) {
          const searchLower = search.toLowerCase()
          const employeeNames = getEmployeeNames(item.details)
          const matchesSearch =
            formatDate(item.date).toLowerCase().includes(searchLower) ||
            item.narration?.toLowerCase().includes(searchLower) ||
            employeeNames.toLowerCase().includes(searchLower) ||
            item.details?.some((d) => d.status?.toLowerCase().includes(searchLower))
          if (!matchesSearch) return false
        }

        // Status filter - filter by attendance status if needed
        if (filters.status) {
          const hasStatus = item.details?.some((d) => d.status === filters.status)
          if (!hasStatus) return false
        }

        return true
      })
      .map((item, index) => ({
        ...item,
        SNo: index + 1,
        formattedDate: formatDate(item.date),
        employeeCount: item.details?.length || 0,
        employeeNames: getEmployeeNames(item.details),
        narrationShort: item.narration?.substring(0, 50) + (item.narration?.length > 50 ? '...' : '') || '-',
        formattedCreatedDate: formatCreatedDate(item.CreatedDate),
      }))
  }, [attendances, search, filters])

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('staffattendance.slNo') || 'Sl No', width: '60px' },
    { key: 'formattedDate', label: t('staffattendance.date') || 'Date', width: '110px' },
    { key: 'employeeCount', label: t('common.table.slNo') === 'Sl No' ? 'Count' : 'Employee Count', width: '90px' },
    { key: 'employeeNames', label: t('staffattendance.employee') || 'Employees', width: '220px' },
    { key: 'narrationShort', label: t('staffattendance.narration') || 'Narration', width: '180px' },
  ]

  const actions = [
    ...(canEdit
      ? [
          {
            label: <FaEdit size={16} />,
            className: 'text-yellow-600 hover:text-yellow-800',
            onClick: handleEdit,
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
        pageTitle={t('apps.payroll') || 'Payroll'}
        subTitle={t('staffattendance.title') || 'Staff Attendance'}
        actionButtons={
          canAdd
            ? [
                {
                  label: `${t('common.actions.new') || 'New'} (Ctrl+C)`,
                  onClick: handleAdd,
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

      {/* Filter Section */}
      <div className="p-4 bg-white m-1 rounded shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Status Filter */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('staffattendance.status') || 'Status'}
            </label>
            <select
              className="border border-gray-300 p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              disabled={loading}
            >
              <option value="">All Status</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Leave">Leave</option>
              <option value="HalfDay">Half Day</option>
              <option value="OnDuty">On Duty</option>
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
          data={filteredAttendances}
          actions={actions}
          loading={loading}
          emptyMessage={t('staffattendance.empty') || 'No attendance records found'}
        />
      </div>
    </>
  )
}

export default StaffAttendanceList
