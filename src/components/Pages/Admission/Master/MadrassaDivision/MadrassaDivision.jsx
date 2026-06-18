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

const MadrassaDivision = () => {
  const { t } = useTranslation()

  /* ================= STATE ================= */

  const [madrassaDivisions, setMadrassaDivisions] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('madrassadivision')
  const [mode, setMode] = useState('add') // add | view | edit
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    Division: '',
  })

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const isReadOnly = mode === 'view'

  /* ================= API ================= */

const fetchMadrassaDivisions = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/madrassadivisions', {
        branchId: Number(BRANCH_ID),
        userId: null,
      })
      setMadrassaDivisions(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Error fetching madrassa divisions:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchMadrassaDivisions()
  }, [fetchMadrassaDivisions])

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
    setFormData({ Division: '' })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setFormData({ Division: row.Division })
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

    if (!formData.Division.trim()) {
      setErrors({
        Division: t('common.validation.required', {
          field: t('madrassaDivisionPage.form.division'),
        }),
      })
      return
    }

    setErrors({})

    try {
      setIsSaving(true)

if (mode === 'add') {
        await axiosInstance.post('/save-madrassadivision', {
          Division: formData.Division,
          branchId: BRANCH_ID,
          CreatedUser: null,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-madrassadivision/${selectedRow.DivisionId}`,
          {
            Division: formData.Division,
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
          { item: t('madrassaDivisionPage.title') }
        )
      )

      await fetchMadrassaDivisions()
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
      text: t('madrassaDivisionPage.confirm.delete', {
        item: t('madrassaDivisionPage.title'),
      }),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(
        `/delete-madrassadivision/${row.DivisionId}`
      )

      showToast.success(
        t('common.messages.deleteSuccess', {
          item: t('madrassaDivisionPage.title'),
        })
      )

      await fetchMadrassaDivisions()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredMadrassaDivisions = madrassaDivisions.filter((item) =>
    item.Division?.toLowerCase().includes(search.toLowerCase())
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
      key: 'Division',
      label: t('madrassaDivisionPage.table.division'),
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
        subTitle={t('madrassaDivisionPage.title')}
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
          data={filteredMadrassaDivisions}
          actions={actions}
          loading={loading}
          emptyMessage={t('madrassaDivisionPage.empty')}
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
          label={t('madrassaDivisionPage.form.division')}
          value={formData.Division}
          readOnly={isReadOnly}
          required
          error={errors.Division}
          onChange={(e) => {
            handleChange('Division', e.target.value)
            setErrors((prev) => ({ ...prev, Division: '' }))
          }}
        />
      </Modal>
    </>
  )
}

export default MadrassaDivision