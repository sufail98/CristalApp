import React, { useEffect, useState } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { showToast } from '../../../../../utils/toast'
import { FaEdit, FaTrash } from 'react-icons/fa'
import Navbar from '../../../../Common/Navbar'
import ScholasticTermModal from './ScholasticTermModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'


const BRANCH_ID = 1

const ScholasticTerms = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const userId = useSelector((state) => state.auth.userData?.id)

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('scholasticterms')

  /* ================= FETCH ================= */
  const fetchData = async () => {
    try {
      setLoading(true)
     const res = await axiosInstance.post('/examscholasticterms', { branchId: BRANCH_ID, userId: String(userId) })
      setData(res.data || [])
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
      icon: 'warning',
      showCancelButton: true,
    })

    if (!confirm.isConfirmed) return

    try {
      await axiosInstance.get(
        `/delete-examscholasticterms/${row.ExamScholasticTermId}`
      )
      showToast.success('Deleted successfully')
      fetchData()
    } catch (err) {
      showToast.error('Delete failed')
    }
  }

  /* ================= TABLE ================= */
  const filtered = data.filter((item) =>
    item.ExamScholasticTermName?.toLowerCase().includes(search.toLowerCase())
  )

  const tableData = filtered.map((item, index) => ({
    ...item,
    SNo: index + 1,
    statusText: item.Status ? 'Active' : 'Inactive',
  }))

  const columns = [
    { key: 'SNo', label: 'S.No', width: '60px' },
    { key: 'ExamScholasticTermName', label: 'Scholastic Term' },
    { key: 'statusText', label: 'Status' },
  ]

 const actions = [
    ...(canEdit ? [{ label: <FaEdit className="text-yellow-600" />, onClick: openEdit }] : []),
    ...(canDelete ? [{ label: <FaTrash className="text-red-600" />, onClick: handleDelete }] : []),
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
        subTitle="Scholastic Terms"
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
      />

      <ScholasticTermModal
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

export default ScholasticTerms