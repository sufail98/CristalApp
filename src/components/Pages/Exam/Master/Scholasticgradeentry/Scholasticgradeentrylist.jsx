import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const ScholasticGradeEntryList = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const navigate = useNavigate()

  const userId = useSelector((state) => state.auth.userData?.id)

  const examApp = apps.find((app) => app.url === '/exam/dashboard')
  const menus = examApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('scholasticgradeentry')

  /* ================= FETCH ================= */
  const fetchData = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/examscholasticgradeentry', { branchId: BRANCH_ID, userId: String(userId) })
      setData(res.data?.data || res.data || [])
    } catch (err) {
      console.error(err)
      showToast.error('Error fetching data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  /* ================= NAV ================= */
  const goToAdd = () => navigate('/exam/master/scholastic-grade-entry/add')
 const goToEdit = (row) =>
  navigate(
    `/exam/master/scholastic-grade-entry/edit/${row.GradeEntryId}`,
      { state: { editData: row } }
    )

  /* ================= DELETE ================= */
  const handleDelete = async (row) => {
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: 'This action cannot be undone.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Delete',
    cancelButtonText: 'Cancel',
  })
  if (!result.isConfirmed) return

  const id = row.GradeEntryId  // ✅ fixed
  if (!id) {
    showToast.error('Invalid record ID')
    return
  }

  try {
    await axiosInstance.get(`/delete-examscholasticgradeentry/${id}`)
    showToast.success('Deleted successfully')
    fetchData()
  } catch (err) {
    console.error(err?.response?.data || err)
    showToast.error(err?.response?.data?.message || 'Delete failed')
  }
}

  /* ================= TABLE ================= */
  const filtered = data.filter(
    (item) =>
      item.AccYear?.toLowerCase().includes(search.toLowerCase()) ||
      item.Date?.includes(search)
  )

  const tableData = filtered.map((item, index) => ({
    ...item,
    SNo: index + 1,
    statusText: item.Status ? 'Active' : 'Inactive',
  }))

  const columns = [
    { key: 'SNo', label: 'S.No', width: '60px' },
    { key: 'AccYear', label: 'Academic Year' },
    { key: 'Date', label: 'Date' },
    { key: 'ExamScholasticTermName', label: 'ScholasticTermName' },
    { key: 'ScholasticActivities', label: 'ScholasticActivities' },
    { key: 'statusText', label: 'Status' },
  ]

const actions = [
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
        pageTitle="Exam"
        subTitle="Scholastic Grade Entry"
        actionButtons={canAdd ? [{ label: 'New', onClick: goToAdd }] : []}
        search={{ value: search, onChange: setSearch }}
      />
      <ContentTable
        columns={columns}
        data={tableData}
        actions={actions}
        loading={loading}
        emptyMessage="No scholastic grade entries found."
      />
    </>
  )
}

export default ScholasticGradeEntryList