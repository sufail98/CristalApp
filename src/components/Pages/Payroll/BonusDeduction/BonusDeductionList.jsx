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

const BonusDeductionList = () => {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch]   = useState('')

  const {
    canAdd, canEdit, canDelete, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('bonusdeductionmaster')

  const { t }    = useTranslation()
  const navigate = useNavigate()
  const userId   = useSelector((state) => state.auth?.userData?.id || 0)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus      = payrollApp?.menus || []

  /* ── Fetch ── */
 const fetchRecords = useCallback(async () => {
  try {
    setLoading(true)
    const res = await axiosInstance.post('/getall-bonusdeductionmaster', {
      branchId: Number(BRANCH_ID),
      userId:   userId || null,
    })
    console.log('API response:', res.data)
    // Handle all possible response shapes
    const data = res.data?.masters
    console.log('Extracted data:', data)
setRecords(Array.isArray(data) ? data : [])
  } catch (err) {
    console.error('Fetch bonus deduction failed:', err)
    setRecords([])  // 👈 fallback to empty array on error too
  } finally {
    setLoading(false)
  }
}, [userId])

  useEffect(() => { fetchRecords() }, [fetchRecords])

  /* ── Permission guard ── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  /* ── Navigate ── */
  const handleNew  = () => navigate('/payroll/bonus-deduction/new')
  const handleEdit = (row) =>
    navigate(`/payroll/bonus-deduction/edit/${row.bonusDeductionMasterId}`)

  /* ── Delete ── */
  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title:             t('common.confirm.title'),
      text:              'Are you sure you want to delete this record?',
      icon:              'warning',
      showCancelButton:  true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText:  t('common.actions.close'),
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-bonusdeductionmaster/${row.bonusDeductionMasterId}`)
      showToast.success('Deleted successfully')
      await fetchRecords()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  /* ── Filter ── */
  const filteredRecords = records.filter((item) =>
    item.narration?.toLowerCase().includes(search.toLowerCase())
  )

  /* ── Columns ── */
  const columns = [
    { key: 'SNo',       label: t('common.table.slNo'), width: '80px' },
    { key: 'date',      label: 'Date' },
    { key: 'month',     label: 'Month' },
    { key: 'narration', label: 'Narration' },
  ]

  const actions = [
    ...(canEdit
      ? [{ label: <FaEdit size={16} />, className: 'text-yellow-600 hover:text-yellow-800', onClick: handleEdit }]
      : []),
    ...(canDelete
      ? [{ label: <FaTrash size={16} />, className: 'text-red-600 hover:text-red-800', onClick: handleDelete }]
      : []),
  ]

  /* ── Render ── */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle="Bonus & Deduction"
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: handleNew }] : []
        }
        search={{ placeholder: t('common.search'), value: search, onChange: setSearch }}
      />
      <div>
        <ContentTable
          columns={columns}
          data={filteredRecords}
          actions={actions}
          loading={loading}
          emptyMessage="No bonus/deduction records found"
        />
      </div>
    </>
  )
}

export default BonusDeductionList