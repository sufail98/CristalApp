import React, { useEffect, useState, useCallback } from 'react'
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
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import Modal from '../../../../Common/Modal'

const BRANCH_ID = 1

const ConsessionType = () => {
  const { t } = useTranslation()

  /* ================= STATE ================= */

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('consessiontype')
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    ConsessionType: '',
    Percentage: '',
  })

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const isReadOnly = mode === 'view'

  /* ================= API ================= */

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/consession_type/get-all', {
  branchId: Number(BRANCH_ID),
  userId: null,
})

 setData(
  (res.data?.data || res.data || []).map((item) => ({
    ...item,
    id: item.ConcessionTypeId || item.ConsessionTypeId,
  }))
)
    } catch (err) {
      console.error(err)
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

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setFormData({ ConsessionType: '', Percentage: '' })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
      console.log('editRow:', row) 
    setMode('edit')
    setSelectedRow(row)
    setFormData({
      ConsessionType: row.ConsessionType,
      Percentage: row.Percentage,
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

    if (!formData.ConsessionType.trim()) {
      newErrors.ConsessionType = 'Required'
    }

    if (!formData.Percentage) {
      newErrors.Percentage = 'Required'
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      setIsSaving(true)

      const payload = {
  ConsessionType: formData.ConsessionType,
  Percentage: parseFloat(formData.Percentage),
  branchId: BRANCH_ID,
  ...(mode === 'add'
    ? { CreatedUser: null }
    : { ModifiedUser: null }),
}

      if (mode === 'add') {
        await axiosInstance.post(`/consession_type/store`, payload)
      }

      if (mode === 'edit') {
  await axiosInstance.post(`/consession_type/update/${selectedRow.id}`, payload)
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
    console.log(row)
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this record?',
      icon: 'warning',
      showCancelButton: true,
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
     await axiosInstance.get(`/consession_type/delete/${row.id}`)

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
    item.ConsessionType?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    { key: 'SNo', label: 'Sl No', width: '80px' },
    { key: 'ConsessionType', label: 'Consession Type' },
    { key: 'Percentage', label: 'Percentage (%)' },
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
        pageTitle="Admission"
        subTitle="Consession Type"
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
          label="Consession Type"
          value={formData.ConsessionType}
          required
          error={errors.ConsessionType}
          readOnly={isReadOnly}
          onChange={(e) => handleChange('ConsessionType', e.target.value)}
        />

        <TextInput
          label="Percentage"
          type="number"
          value={formData.Percentage}
          required
          error={errors.Percentage}
          readOnly={isReadOnly}
          onChange={(e) => handleChange('Percentage', e.target.value)}
        />
      </Modal>
    </>
  )
}

export default ConsessionType