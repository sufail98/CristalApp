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

const SalaryAdvancePayment = () => {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch]   = useState('')

  const {
    canAdd, canEdit, canDelete, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('salaryadvancepayment')

  const { t }    = useTranslation()
  const navigate = useNavigate()
  const userId   = useSelector((state) => state.auth?.userData?.id || 0)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus      = payrollApp?.menus || []

  /* ================= FETCH ================= */

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/getall-salaryadvancepayment', {
        branchId: Number(BRANCH_ID),
        userId:   userId || null,
      })
      setRecords(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch salary advance payment failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => { fetchRecords() }, [fetchRecords])

  /* ================= PERMISSION GUARD ================= */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  /* ================= NAVIGATE ================= */

  const handleNew  = () => navigate('/payroll/salary-advance-payment/new')
  const handleEdit = (row) =>
    navigate(`/payroll/salary-advance-payment/edit/${row.advanceMasterId}`)

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title:             t('common.confirm.title'),
      text:              t('salaryAdvancePaymentPage.confirm.delete'),
      icon:              'warning',
      showCancelButton:  true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText:  t('common.actions.close'),
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-salaryadvancepayment/${row.advanceMasterId}`)
      showToast.success(t('salaryAdvancePaymentPage.toast.deleted'))
      await fetchRecords()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('salaryAdvancePaymentPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredRecords = records.filter((item) =>
    item.advanceNo?.toLowerCase().includes(search.toLowerCase()) ||
    item.narration?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo',       label: t('common.table.slNo'), width: '80px' },
    { key: 'advanceNo', label: t('salaryAdvancePaymentPage.table.advanceNo') },
    { key: 'date',      label: t('salaryAdvancePaymentPage.table.date') },
    { key: 'amount',    label: t('salaryAdvancePaymentPage.table.amount') },
    { key: 'month',     label: t('salaryAdvancePaymentPage.table.month') },
    { key: 'narration', label: t('salaryAdvancePaymentPage.table.narration') },
  ]

  const actions = [
    ...(canEdit
      ? [{ label: <FaEdit size={16} />, className: 'text-yellow-600 hover:text-yellow-800', onClick: handleEdit }]
      : []),
    ...(canDelete
      ? [{ label: <FaTrash size={16} />, className: 'text-red-600 hover:text-red-800', onClick: handleDelete }]
      : []),
  ]

  /* ================= RENDER ================= */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle={t('salaryAdvancePaymentPage.title')}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: handleNew }] : []
        }
        search={{ placeholder: t('common.search'), value: search, onChange: setSearch }}
      />
      <div className="">
        <ContentTable
          columns={columns}
          data={filteredRecords}
          actions={actions}
          loading={loading}
          emptyMessage={t('salaryAdvancePaymentPage.empty')}
        />
      </div>
    </>
  )
}

export default SalaryAdvancePayment