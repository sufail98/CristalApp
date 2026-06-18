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

const SalaryVoucherList = () => {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch]   = useState('')

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('salaryvoucher')

  const { t }    = useTranslation()
  const navigate = useNavigate()
  const userId   = useSelector((state) => state.auth?.userData?.id || 0)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus      = payrollApp?.menus || []

  const fetchRecords = useCallback(async () => {
  try {
    setLoading(true)

    const res = await axiosInstance.post('/salarymasters', {
      branchId: BRANCH_ID,
      userId
    })

    console.log("API Response:", res) // full response
    console.log("Response Data:", res.data) // only data

    const data = res.data?.data ?? res.data?.masters ?? res.data ?? []

    setRecords(Array.isArray(data) ? data : [])
  } catch (err) {
    console.error('Fetch salary voucher failed:', err)
    setRecords([])
  } finally {
    setLoading(false)
  }
}, [userId])

  useEffect(() => { fetchRecords() }, [fetchRecords])

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  const handleNew  = () => navigate('/payroll/salary-voucher/new')
  const handleEdit = (row) => navigate(`/payroll/salary-voucher/edit/${row.SalaryMasterId}`)

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: 'Are you sure you want to delete this salary voucher?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })
    if (!result.isConfirmed) return
    try {
      setLoading(true)
      await axiosInstance.get(`/delete-salarymaster/${row.SalaryMasterId}`)
      showToast.success('Deleted successfully')
      await fetchRecords()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  const filteredRecords = records.filter((item) =>
    item.VoucherNo?.toLowerCase().includes(search.toLowerCase()) ||
    item.Narration?.toLowerCase().includes(search.toLowerCase()) ||
    item.voucherNo?.toLowerCase().includes(search.toLowerCase()) ||
    item.narration?.toLowerCase().includes(search.toLowerCase())
  )

  const columns = [
    { key: 'SNo',        label: t('common.table.slNo'), width: '80px' },
    { key: 'VoucherNo',  label: 'Voucher No' },
    { key: 'Date',       label: 'Date',   render: (val) => val?.split('T')[0] || val || '-' },
    { key: 'Month',      label: 'Month',  render: (val) => val?.split('T')[0] || val || '-' },
    { key: 'Narration',  label: 'Narration' },
    { key: 'Salary',     label: 'Salary' },
    { key: 'Bonus',      label: 'Bonus' },
    { key: 'Deduction',  label: 'Deduction' },
  ]

  const actions = [
    ...(canEdit   ? [{ label: <FaEdit size={16} />,  className: 'text-yellow-600 hover:text-yellow-800', onClick: handleEdit }]   : []),
    ...(canDelete ? [{ label: <FaTrash size={16} />, className: 'text-red-600 hover:text-red-800',    onClick: handleDelete }] : []),
  ]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle="Salary Master"
        actionButtons={canAdd ? [{ label: t('common.actions.new'), onClick: handleNew }] : []}
        search={{ placeholder: t('common.search'), value: search, onChange: setSearch }}
      />
      <div>
        <ContentTable
          columns={columns}
          data={filteredRecords}
          actions={actions}
          loading={loading}
          emptyMessage="No salary vouchers found"
        />
      </div>
    </>
  )
}

export default SalaryVoucherList