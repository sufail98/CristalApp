import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const SalarySettingsList = () => {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('salarysettings')

  const { t } = useTranslation()
  const navigate = useNavigate()
  const userId = useSelector((state) => state.auth?.userData?.id || 0)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus = payrollApp?.menus || []

 const fetchRecords = useCallback(async () => {
  try {
    setLoading(true)
    const res = await axiosInstance.post('/getall-salarysettings', {
      branchId: BRANCH_ID,
      userId: String(userId),
    })

    // axiosInstance may return res.data directly (interceptor unwraps),
    // so handle both { data: [...] } and [...] shapes
    const rawList = Array.isArray(res.data?.data)
      ? res.data.data
      : Array.isArray(res.data)
        ? res.data
        : []

    const mapped = rawList.map((item) => {
      const master = item.master ?? item
      const details = item.details ?? []
      const totalAmount = details.reduce(
        (sum, d) => sum + parseFloat(d.amount || 0),
        0
      )
      return { ...master, _details: details, _totalAmount: totalAmount }
    })

    setRecords(mapped)
  } catch (err) {
    console.error('Fetch salary settings failed:', err)
    setRecords([])
  } finally {
    setLoading(false)
  }
}, [userId])

  useEffect(() => {
    if (canView) fetchRecords()
  }, [fetchRecords, canView])

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  const handleNew = () => navigate('/payroll/salary-settings/new')

  const handleEdit = (row) =>
    navigate(`/payroll/salary-settings/edit/${row.salarySettingsId}`)

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title') || 'Are you sure?',
      text: 'Are you sure you want to delete this salary setting?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete') || 'Delete',
      cancelButtonText: t('common.actions.close') || 'Cancel',
    })
    if (!result.isConfirmed) return
    try {
      setLoading(true)
      await axiosInstance.get(`/delete-salarysettings/${row.salarySettingsId}`)
      showToast.success('Deleted successfully')
      await fetchRecords()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  const filteredRecords = records
    .map((item, idx) => ({ ...item, SNo: idx + 1 }))
    .filter((item) => {
      const q = search.toLowerCase()
      return (
        item.employeeName?.toLowerCase().includes(q) ||
        String(item.employeeId || '').includes(q)
      )
    })

  const columns = [
    { key: 'SNo', label: t('common.table.slNo') || 'Sl No', width: '80px' },
    { key: 'employeeId', label: 'Employee ID', width: '120px' },
    {
      key: 'employeeName',
      label: 'Employee Name',
      render: (val) => val || '-',
    },
    {
      key: 'date',
      label: 'Date',
      render: (val) => val?.split('T')[0] || val || '-',
    },
    {
      key: '_totalAmount',
      label: 'Total Amount',
      align: 'right',
      render: (val) =>
        parseFloat(val || 0).toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }),
    },
  ]

  const actions = [
    ...(canEdit
      ? [{ label: <FaEdit size={16} />, className: 'text-yellow-600 hover:text-yellow-800', onClick: handleEdit }]
      : []),
    ...(canDelete
      ? [{ label: <FaTrash size={16} />, className: 'text-red-600 hover:text-red-800', onClick: handleDelete }]
      : []),
  ]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll') || 'Payroll'}
        subTitle="Salary Settings"
        actionButtons={canAdd ? [{ label: t('common.actions.new') || 'New', onClick: handleNew }] : []}
        search={{ placeholder: t('common.search') || 'Search...', value: search, onChange: setSearch }}
      />
      <div>
        <ContentTable
          columns={columns}
          data={filteredRecords}
          actions={actions}
          loading={loading}
          emptyMessage="No salary settings found"
        />
      </div>
    </>
  )
}

export default SalarySettingsList