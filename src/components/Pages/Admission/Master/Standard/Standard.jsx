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

const Standard = () => {
  const { t } = useTranslation()

  /* ================= STATE ================= */

  const [standards, setStandards] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { 
  canAdd, 
  canEdit, 
  canDelete, 
  canView, 
  message, 
  loading: permLoading, 
  fetched: permFetched 
} = usePermission('standard')
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    Standard: '',
    StandardWord: '',
    OrderNo: '',
  })

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []
  const isReadOnly = mode === 'view'

  /* ================= API ================= */

  const fetchStandards = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/standards', {
  branchId: Number(BRANCH_ID),
  userId: null,
})
      setStandards(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Error fetching standards:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
  fetchStandards()
}, [fetchStandards])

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
    setFormData({
      Standard: '',
      StandardWord: '',
      OrderNo: '',
    })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)

    setFormData({
      Standard: row.Standard || '',
      StandardWord: row.StandardWord || '',
      OrderNo: row.OrderNo || '',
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

    const newErrors = {}

    if (!formData.Standard.trim())
      newErrors.Standard = t('common.validation.required')

    if (!formData.StandardWord.trim())
      newErrors.StandardWord = t('common.validation.required')

    if (!formData.OrderNo)
      newErrors.OrderNo = t('common.validation.required')

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setErrors({})

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await axiosInstance.post('/save-standard', {
          Standard: formData.Standard,
          StandardWord: formData.StandardWord,
          OrderNo: Number(formData.OrderNo),
          branchId: BRANCH_ID,
          CreatedUser: null,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-standard/${selectedRow.StandardId}`,
          {
            Standard: formData.Standard,
            StandardWord: formData.StandardWord,
            OrderNo: Number(formData.OrderNo),
            branchId: BRANCH_ID,
            ModifiedUser: null,
          }
        )
      }

      showToast.success(
        t(
          mode === 'add'
            ? 'common.messages.addSuccess'
            : 'common.messages.updateSuccess'
        )
      )

      await fetchStandards()
      closeModal()
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      icon: 'warning',
      showCancelButton: true,
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-standard/${row.StandardId}`)

      showToast.success(t('common.messages.deleteSuccess'))
      await fetchStandards()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredStandards = standards.filter((item) =>
    item.Standard?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '60px',
    },
    {
      key: 'Standard',
      label: 'Standard',
    },
    {
      key: 'StandardWord',
      label: 'Standard Word',
    },
    {
      key: 'OrderNo',
      label: 'Order No',
    },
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
        pageTitle={t('apps.admission')}
        subTitle="Standard"
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
        }
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredStandards}
          actions={actions}
          loading={loading}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={
          mode === 'add'
            ? t('common.actions.new')
            : t('common.actions.edit')
        }
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <TextInput
          label="Standard"
          value={formData.Standard}
          readOnly={isReadOnly}
          required
          error={errors.Standard}
          onChange={(e) => {
            handleChange('Standard', e.target.value)
            setErrors((prev) => ({ ...prev, Standard: '' }))
          }}
        />

        <TextInput
          label="Standard Word"
          value={formData.StandardWord}
          readOnly={isReadOnly}
          required
          error={errors.StandardWord}
          onChange={(e) => {
            handleChange('StandardWord', e.target.value)
            setErrors((prev) => ({ ...prev, StandardWord: '' }))
          }}
        />

        <TextInput
          label="Order No"
          type="number"
          value={formData.OrderNo}
          readOnly={isReadOnly}
          required
          error={errors.OrderNo}
          onChange={(e) => {
            handleChange('OrderNo', e.target.value)
            setErrors((prev) => ({ ...prev, OrderNo: '' }))
          }}
        />
      </Modal>
    </>
  )
}

export default Standard