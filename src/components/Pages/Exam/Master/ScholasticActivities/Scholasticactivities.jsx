import React, { useEffect, useState } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { showToast } from '../../../../../utils/toast'
import { FaEdit, FaTrash } from 'react-icons/fa'
import Navbar from '../../../../Common/Navbar'
import ScholasticActivitiesModal from './ScholasticActivitiesModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const ScholasticActivities = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const userId = useSelector((state) => state.auth.userData?.id)

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('scholasticactivities')

  /* ================= FETCH ================= */
  const fetchData = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/examscholasticactivities', { branchId: BRANCH_ID, userId: String(userId) })
      console.log(res);
      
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

  /* ================= MODAL ================= */
  const openAdd = () => {
    setMode('add')
    setSelectedRow(null)
    setIsModalOpen(true)
  }

  const openEdit = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setIsModalOpen(true)
  }

  /* ================= DELETE ================= */
  const handleDelete = async (row) => {
    const confirm = await Swal.fire({
      title: 'Are you sure?',
      text: 'This action cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    })

    if (!confirm.isConfirmed) return

    try {
      await axiosInstance.get(
        `/delete-examscholasticactivities/${row.ScholasticActivitiesId}`
      )
      showToast.success('Deleted successfully')
      fetchData()
    } catch (err) {
      console.error(err)
      showToast.error('Delete failed')
    }
  }

  /* ================= TABLE ================= */
  const filtered = data.filter(
    (item) =>
      item.ScholasticActivities?.toLowerCase().includes(search.toLowerCase()) ||
      item.Part?.toLowerCase().includes(search.toLowerCase())
  )

  const tableData = filtered.map((item, index) => ({
    ...item,
    SNo: index + 1,
  }))

  const columns = [
    { key: 'SNo', label: 'S.No', width: '60px' },
    { key: 'OrderNo', label: 'Order No' },
    { key: 'ScholasticActivities', label: 'Scholastic Activity' },
    { key: 'Part', label: 'Part' },
    { key: 'Weightage', label: 'Weightage' },
  ]

  const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: openEdit,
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
        pageTitle="Exam"
        subTitle="Scholastic Activities"
        actionButtons={canAdd ? [{ label: 'New', onClick: openAdd }] : []}
        search={{
          value: search,
          onChange: setSearch,
        }}
      />

      <ContentTable
        columns={columns}
        data={tableData}
        actions={actions}
        loading={loading}
        emptyMessage="No scholastic activities found."
      />

      <ScholasticActivitiesModal
        isOpen={isModalOpen}
        mode={mode}
        selectedRow={selectedRow}
        onClose={() => setIsModalOpen(false)}
        refresh={fetchData}
        userId={userId}
      />
    </>
  )
}

export default ScholasticActivities