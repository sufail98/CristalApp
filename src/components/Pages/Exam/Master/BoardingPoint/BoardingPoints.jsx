import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { showToast } from '../../../../../utils/toast'
import { FaEdit, FaTrash } from 'react-icons/fa'
import Navbar from '../../../../Common/Navbar'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import BoardingPointModal from './BoardingPointModal'

const BRANCH_ID = 1

const BoardingPoints = () => {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { 
  canAdd, 
  canEdit, 
  canDelete, 
  canView, 
  message, 
  loading: permLoading, 
  fetched: permFetched 
} = usePermission('boardingpoints')
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const userId = useSelector((state) => state.auth.userData?.id)
  

  /* ================= FETCH ================= */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/boardingpoints', {
        branchId: Number(BRANCH_ID),
        userId: null,
      })
      setData(res.data?.data || res.data || [])
    } catch (err) {
      console.error(err)
      showToast.error('Error fetching data')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) {
  return <NoAccess message={message.view} />
}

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
        `/delete-boardingpoint/${row.BoardingPointId}`
      )
      showToast.success('Deleted successfully')
      fetchData()
    } catch (err) {
      showToast.error('Delete failed')
    }
  }

  /* ================= TABLE ================= */
  const filtered = data.filter(
    (item) =>
      item.Narration?.toLowerCase().includes(search.toLowerCase()) ||
      String(item.PlaceId)?.includes(search) ||
      String(item.RouteId)?.includes(search)
  )

  const tableData = filtered.map((item, index) => ({
    ...item,
    SNo: index + 1,
  }))

  const columns = [
    { key: 'SNo', label: 'S.No', width: '60px' },
    { key: 'OrdeNo', label: 'Order No' },
    { key: 'Place', label: 'Place ' },
    { key: 'Route', label: 'Route ' },
    { key: 'Fare', label: 'Fare' },
    { key: 'Narration', label: 'Narration' },
  ]

  const actions = [
  ...(canEdit ? [{
    label: <FaEdit className="text-yellow-600" />,
    onClick: openEdit,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash className="text-red-600" />,
    onClick: handleDelete,
  }] : []),
]

  return (
    <>
      <Navbar
        pageTitle="Transport"
        subTitle="Boarding Points"
        actionButtons={
  canAdd ? [{ label: 'New', onClick: openAdd }] : []
}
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

      <BoardingPointModal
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

export default BoardingPoints