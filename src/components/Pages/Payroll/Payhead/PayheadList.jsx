import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useSelector } from 'react-redux'
import PayheadFormModal from './PayheadFormModal'

const BRANCH_ID = 1

const PayheadList = () => {
  const [records, setRecords]     = useState([])
  const [loading, setLoading]     = useState(false)
  const [search, setSearch]       = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode]           = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('payhead')

  const { t }  = useTranslation()
  const userId = useSelector((state) => state.auth?.userData?.id || 0)

  const payrollApp = apps.find((app) => app.nameKey === 'apps.payroll')
  const menus      = payrollApp?.menus || []

  const fetchRecords = useCallback(async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.post('/getall-payhead', { branchId: BRANCH_ID, userId })
      const data = res.data?.data ?? res.data ?? []
      setRecords(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch payhead failed:', err)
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

  const openAdd  = () => { setMode('add');  setSelectedRow(null); setIsModalOpen(true) }
  const openEdit = (row) => { setMode('edit'); setSelectedRow(row);  setIsModalOpen(true) }

  const handleDelete = async (row) => {
  const result = await Swal.fire({
    title: t('common.confirm.title'),
    text: 'Are you sure you want to delete this payhead?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: t('common.actions.delete'),
    cancelButtonText: t('common.actions.close'),
  })

  if (!result.isConfirmed) return

  try {
    setLoading(true)

    const response = await axiosInstance.get(
  `/delete-payhead/${row.payheadId}`
)

const resData = response?.data

// Delete failed
if (
  resData?.success === false ||
  resData?.status === false ||
  resData?.deleted === false ||
  resData?.message?.toLowerCase().includes('used') ||
  resData?.message?.toLowerCase().includes('cannot') ||
  resData?.message?.toLowerCase().includes('foreign key')
) {
  showToast.error(
    resData?.message ||
    'This payhead is used in another page'
  )
  return
}

// Delete success
showToast.success('Deleted successfully')
await fetchRecords()

  } catch (err) {
    console.error('Delete failed:', err)

    const errorMessage =
      err?.response?.data?.message ||
      'This payhead is used in another page'

    showToast.error(errorMessage)

  } finally {
    setLoading(false)
  }
}

  const filteredRecords = records.filter((item) =>
    item.payheadName?.toLowerCase().includes(search.toLowerCase()) ||
    item.type?.toLowerCase().includes(search.toLowerCase())
  )

  const columns = [
    { key: 'SNo',         label: t('common.table.slNo'), width: '80px' },
    { key: 'payheadName', label: 'Payhead Name' },
    { key: 'type',        label: 'Type' },
    { key: 'narration',   label: 'Narration' },
  ]

  const actions = [
    ...(canEdit   ? [{ label: <FaEdit size={16} />,  className: 'text-yellow-600 hover:text-yellow-800', onClick: openEdit }]      : []),
    ...(canDelete ? [{ label: <FaTrash size={16} />, className: 'text-red-600 hover:text-red-800',    onClick: handleDelete }] : []),
  ]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.payroll')}
        subTitle="Pay Head"
        actionButtons={canAdd ? [{ label: t('common.actions.new'), onClick: openAdd }] : []}
        search={{ placeholder: t('common.search'), value: search, onChange: setSearch }}
      />
      <div>
        <ContentTable
          columns={columns}
          data={filteredRecords}
          actions={actions}
          loading={loading}
          emptyMessage="No payheads found"
        />
      </div>

      <PayheadFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchRecords}
      />
    </>
  )
}

export default PayheadList