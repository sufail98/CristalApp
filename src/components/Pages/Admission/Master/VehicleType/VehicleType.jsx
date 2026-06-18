import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import Modal from '../../../../Common/Modal'

const BRANCH_ID = 1

const VehicleType = () => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const admissionApp = apps.find(app => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const [vehicleTypes, setVehicleTypes] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})

  /* ✅ SEARCH STATE (PAGE OWNED) */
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
} = usePermission('vehicletype')
  const [mode, setMode] = useState('add') // add | view | edit
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    VehicleType: '',
  })

  const isReadOnly = mode === 'view'

  /* ================= API ================= */

 const fetchVehicleTypes = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/vehicletypes', {
        branchId: Number(BRANCH_ID),
        userId: null,
      })
      setVehicleTypes(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch vehicle types failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchVehicleTypes()
  }, [fetchVehicleTypes])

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
    setFormData({ VehicleType: '' })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setFormData({ VehicleType: row.VehicleType })
    setErrors({})
    setIsModalOpen(true)
  }

  const closeModal = () => setIsModalOpen(false)

  const handleChange = (value) => {
    setFormData({ VehicleType: value })
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return

    if (!formData.VehicleType.trim()) {
      setErrors({
        VehicleType: t('common.validation.required', {
          field: t('vehicleTypePage.form.vehicleType'),
        }),
      })
      return
    }

    setErrors({})

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await axiosInstance.post('/save-vehicletype', {
          VehicleType: formData.VehicleType,
          branchId: BRANCH_ID,
          CreatedUser: null,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-vehicletype/${selectedRow.VehicleTypeId || selectedRow.id}`,
          {
            VehicleType: formData.VehicleType,
            branchId: BRANCH_ID,
            ModifiedUser: null,
          }
        )
      }

      showToast.success(
        t(
          mode === 'add'
            ? 'common.messages.addSuccess'
            : 'common.messages.updateSuccess',
          { item: t('vehicleTypePage.title') }
        )
      )

      await fetchVehicleTypes()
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
      title: t('common.confirm.deleteTitle'),
      text: t('common.confirm.deleteText', {
        item: t('vehicleTypePage.title'),
      }),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.cancel'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-vehicletype/${row.VehicleTypeId || row.id}`)
      showToast.success(
        t('common.messages.deleteSuccess', {
          item: t('vehicleTypePage.title'),
        })
      )
      await fetchVehicleTypes()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredVehicleTypes = vehicleTypes.filter((item) =>
    item.VehicleType?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'left',
      width: '60px',
    },
    { 
      key: 'VehicleType', 
      label: t('vehicleTypePage.table.vehicleType'),
      align: 'left',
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
        subTitle={t('vehicleTypePage.title')}
        actionButtons={
  canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
}
        /* ✅ SEARCH IN NAVBAR */
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredVehicleTypes}
          actions={actions}
          loading={loading}
          emptyMessage={t('vehicleTypePage.empty')}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={
          mode === 'add'
            ? t('common.actions.new')
            : mode === 'edit'
            ? t('common.actions.edit')
            : t('common.actions.view')
        }
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <TextInput
          label={t('vehicleTypePage.form.vehicleType')}
          value={formData.VehicleType}
          readOnly={isReadOnly}
          required
          error={errors.VehicleType}
          onChange={(e) => {
            handleChange(e.target.value)
            setErrors((prev) => ({ ...prev, VehicleType: '' }))
          }}
        />
      </Modal>
    </>
  )
}

export default VehicleType