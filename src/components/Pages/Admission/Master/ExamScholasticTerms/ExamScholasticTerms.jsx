import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import Navbar from '../../../../Common/Navbar'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { showToast } from '../../../../../utils/toast'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import Modal from '../../../../Common/Modal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const ExamScholasticTerms = () => {
  const { t } = useTranslation()

  /* ================= STATE ================= */

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('examscholasticterms')
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    ExamScholasticTermName: '',
    Status: true,
  })

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const isReadOnly = mode === 'view'

  /* ================= API ================= */

  const fetchData = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/examscholasticterms', { branchId: BRANCH_ID, userId: String(userId) })
      setData(
        (res.data || []).map((item) => ({
          ...item,
          id: item.ExamScholasticTermId,
        }))
      )
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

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

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setFormData({ ExamScholasticTermName: '', Status: true })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setFormData({
      ExamScholasticTermName: row.ExamScholasticTermName,
      Status: row.Status,
    })
    setErrors({})
    setIsModalOpen(true)
  }

  const closeModal = () => setIsModalOpen(false)

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return

    let newErrors = {}

    if (!formData.ExamScholasticTermName.trim()) {
      newErrors.ExamScholasticTermName = 'Required'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      setIsSaving(true)

      const payload = {
        ExamScholasticTermName: formData.ExamScholasticTermName,
        Status: formData.Status,
        branchId: BRANCH_ID,
        CreatedUser: userId,
      }

      if (mode === 'add') {
        await axiosInstance.post(`/save-examscholasticterms`, payload)
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-examscholasticterms/${selectedRow.id}`,
          payload
        )
      }

      showToast.success(
        mode === 'add' ? 'Added successfully' : 'Updated successfully'
      )

      await fetchData()
      closeModal()
    } catch (err) {
      console.error(err)
      showToast.error('Error occurred')
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this record?',
      icon: 'warning',
      showCancelButton: true,
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-examscholasticterms/${row.id}`)
      showToast.success('Deleted successfully')
      await fetchData()
    } catch (err) {
      console.error(err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredData = data.filter((item) =>
    item.ExamScholasticTermName?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    { key: 'SNo', label: 'Sl No', width: '80px' },
    { key: 'ExamScholasticTermName', label: 'Exam Scholastic Term Name' },
    { key: 'Status', label: 'Status' },
  ]

 const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: openEditModal,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
  }] : []),
]

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Exam"
        subTitle="Exam Scholastic Terms"
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
        }
        search={{
          placeholder: 'Search',
          value: search,
          onChange: setSearch,
        }}
      />

      <ContentTable
        columns={columns}
        data={filteredData}
        actions={actions}
        loading={loading}
      />

      <Modal
        isOpen={isModalOpen}
        title={mode === 'add' ? 'New' : 'Edit'}
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <TextInput
          label="Exam Scholastic Term Name"
          value={formData.ExamScholasticTermName}
          required
          error={errors.ExamScholasticTermName}
          readOnly={isReadOnly}
          onChange={(e) => handleChange('ExamScholasticTermName', e.target.value)}
        />

       <div className="flex items-center gap-3">
  <label className="text-sm font-medium text-gray-700">Status</label>
  <input
    type="checkbox"
    checked={formData.Status}
    disabled={isReadOnly}
    onChange={(e) => handleChange('Status', e.target.checked)}
    className="w-4 h-4 accent-blue-600 cursor-pointer"
  />
</div>
      </Modal>
    </>
  )
}

export default ExamScholasticTerms