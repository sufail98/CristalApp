import React, { useEffect, useState } from 'react'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import Modal from '../../../Common/Modal'

const BRANCH_ID = 1

const TaxMaster = () => {
  const [taxMasters, setTaxMasters] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})

  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData?.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const initialFormData = {
    taxName: '',
    rate: '',
    calculatingMode: '',
    active: true,
    narration: '',
  }

  const [formData, setFormData] = useState(initialFormData)

  const { t } = useTranslation()

  const accountsApp = apps.find((app) => app.url === '/accounts')
  const menus = accountsApp?.menus || []

  const {
    canAdd,
    canEdit,
    canDelete,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('taxmaster')

  const isReadOnly = mode === 'view'

  /* ================= API ================= */

  const fetchTaxMasters = async () => {
    try {
      setLoading(true)
       const res = await axiosInstance.post('/tax-masters', {  
      branchId: BRANCH_ID,                           
      userId,                                     
    })
      const data = res.data?.data || res.data || []
      setTaxMasters(data)
    } catch (err) {
      console.error('Fetch tax masters failed:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchTaxMasterById = async (id) => {
    try {
      const res = await axiosInstance.get(`/get-tax-master-byId/${id}`)
      return res.data?.data || res.data
    } catch (err) {
      console.error('Fetch tax master by ID failed:', err)
      return null
    }
  }

  useEffect(() => {
    fetchTaxMasters()
  }, [])

  /* ================= MODAL ================= */

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setFormData(initialFormData)
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = async (row) => {
    setMode('edit')
    setSelectedRow(row)

    const id = row.id || row.taxId
    const freshData = await fetchTaxMasterById(id)
    const dataToUse = freshData || row

    setFormData({
      taxName: dataToUse.taxName || '',
      rate: dataToUse.rate?.toString() || '',
      calculatingMode: dataToUse.calculatingMode || '',
      active: dataToUse.active ?? true,
      narration: dataToUse.narration || '',
    })

    setErrors({})
    setIsModalOpen(true)
  }

  const openViewModal = async (row) => {
    setMode('view')
    setSelectedRow(row)

    const id = row.id || row.taxId
    const freshData = await fetchTaxMasterById(id)
    const dataToUse = freshData || row

    setFormData({
      taxName: dataToUse.taxName || '',
      rate: dataToUse.rate?.toString() || '',
      calculatingMode: dataToUse.calculatingMode || '',
      active: dataToUse.active ?? true,
      narration: dataToUse.narration || '',
    })

    setErrors({})
    setIsModalOpen(true)
  }

  const closeModal = () => setIsModalOpen(false)

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}

    if (!formData.taxName.trim()) {
      newErrors.taxName = t('common.validation.required')
    }

    if (!formData.rate.toString().trim()) {
      newErrors.rate = t('common.validation.required')
    }

    if (!formData.calculatingMode.trim()) {
      newErrors.calculatingMode = t('common.validation.required')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return
    if (!validateForm()) return

    try {
      setIsSaving(true)

      const payload = {
        taxName: formData.taxName.trim(),
        rate: formData.rate,
        calculatingMode: formData.calculatingMode.trim(),
        active: true,
        narration: formData.narration.trim(),
        branchId: String(BRANCH_ID),
      }

      if (mode === 'add') {
        const addPayload = {
          ...payload,
          CreatedUser: String(userId),
        }
        await axiosInstance.post('/save-tax-master', addPayload)
        showToast.success(t('menus.taxMasterPage.toast.added'))
      }

      if (mode === 'edit') {
        const id = selectedRow.id || selectedRow.taxId
        const updatePayload = {
          ...payload,
          ModifiedUser: String(userId),
        }
        await axiosInstance.post(`/update-tax-master/${id}`, updatePayload)
        showToast.success(t('menus.taxMasterPage.toast.updated'))
      }

      await fetchTaxMasters()
      closeModal()
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('menus.taxMasterPage.toast.error'))
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('menus.taxMasterPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.id || row.taxId
      await axiosInstance.get(`/delete-tax-master/${id}`)
      showToast.success(t('menus.taxMasterPage.toast.deleted'))
      await fetchTaxMasters()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('menus.taxMasterPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredTaxMasters = taxMasters.filter((item) => {
    const searchLower = search.toLowerCase()
    return (
      item.taxName?.toLowerCase().includes(searchLower) ||
      item.calculatingMode?.toLowerCase().includes(searchLower) ||
      item.narration?.toLowerCase().includes(searchLower)
    )
  })

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '60px',
    },
    {
      key: 'taxName',
      label: t('menus.taxMasterPage.table.taxName'),
    },
    {
      key: 'rate',
      label: t('menus.taxMasterPage.table.rate'),
      width: '100px',
    },
    {
      key: 'calculatingMode',
      label: t('menus.taxMasterPage.table.calculatingMode'),
      width: '150px',
    },
    {
      key: 'narration',
      label: t('menus.taxMasterPage.table.narration'),
      width: '200px',
    },
  ]

  const actions = [
    ...(canEdit
      ? [
          {
            label: <FaEdit size={16} />,
            className: 'text-yellow-600 hover:text-yellow-800',
            onClick: openEditModal,
          },
        ]
      : []),
    ...(canDelete
      ? [
          {
            label: <FaTrash size={16} />,
            className: 'text-red-600 hover:text-red-800',
            onClick: handleDelete,
          },
        ]
      : []),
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
        pageTitle={t('apps.accounts')}
        subTitle={t('menus.taxMasterPage.title')}
        actionButtons={
          canAdd
            ? [{ label: t('common.actions.new'), onClick: openAddModal }]
            : []
        }
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="space-y-0">
        <ContentTable
          columns={columns}
          data={filteredTaxMasters}
          actions={actions}
          loading={loading}
          emptyMessage={t('menus.taxMasterPage.empty')}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={t(`menus.taxMasterPage.modal.${mode}`)}
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tax Name */}
          <TextInput
            label={t('menus.taxMasterPage.form.taxName')}
            value={formData.taxName}
            readOnly={isReadOnly}
            required
            error={errors.taxName}
            onChange={(e) => handleChange('taxName', e.target.value)}
          />

          {/* Rate */}
          <TextInput
            label={t('menus.taxMasterPage.form.rate')}
            value={formData.rate}
            readOnly={isReadOnly}
            required
            type="number"
            error={errors.rate}
            onChange={(e) => handleChange('rate', e.target.value)}
          />

          {/* Calculating Mode */}
          <TextInput
            label={t('menus.taxMasterPage.form.calculatingMode')}
            value={formData.calculatingMode}
            readOnly={isReadOnly}
            required
            error={errors.calculatingMode}
            onChange={(e) => handleChange('calculatingMode', e.target.value)}
          />

          {/* Active Toggle */}
          
          {/* Narration - Full width */}
          <div className="md:col-span-2">
            <TextInput
              label={t('menus.taxMasterPage.form.narration')}
              value={formData.narration}
              readOnly={isReadOnly}
              error={errors.narration}
              onChange={(e) => handleChange('narration', e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </>
  )
}

export default TaxMaster