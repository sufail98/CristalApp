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

const MadrassaStandard = () => {
  const { t } = useTranslation()

  /* ================= STATE ================= */

  const [madrassaStandards, setMadrassaStandards] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('madrassastandard')
  const [mode, setMode] = useState('add') // add | view | edit
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    Standard: '',
  })

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const isReadOnly = mode === 'view'

  /* ================= API ================= */

  const fetchMadrassaStandards = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/madrassastandards', {
        branchId: Number(BRANCH_ID),
        userId: Number(userId),
      })
      setMadrassaStandards(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Error fetching madrassa standards:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchMadrassaStandards()
  }, [fetchMadrassaStandards])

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
    setFormData({ Standard: '' })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setFormData({ Standard: row.Standard })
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

    if (!formData.Standard.trim()) {
      setErrors({
        Standard: t('common.validation.required', {
          field: t('madrassaStandardPage.form.standard'),
        }),
      })
      return
    }

    setErrors({})

    try {
      setIsSaving(true)

       if (mode === 'add') {
        await axiosInstance.post('/save-madrassastandard', {
          Standard: formData.Standard,
          branchId: BRANCH_ID,
          CreatedUser: null,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-madrassastandard/${selectedRow.StandardId}`,
          {
            Standard: formData.Standard,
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
          { item: t('madrassaStandardPage.title') }
        )
      )

      await fetchMadrassaStandards()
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
      text: t('madrassaStandardPage.confirm.delete', {
        item: t('madrassaStandardPage.title'),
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
        `/delete-madrassastandard/${row.StandardId}`
      )

      showToast.success(
        t('common.messages.deleteSuccess', {
          item: t('madrassaStandardPage.title'),
        })
      )

      await fetchMadrassaStandards()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredMadrassaStandards = madrassaStandards.filter((item) =>
    item.Standard?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      align: 'left',
      width: '80px',
    },
    {
      key: 'Standard',
      label: t('madrassaStandardPage.table.class'),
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
        subTitle={t('madrassaStandardPage.title')}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
        }
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className=" ">
        <ContentTable
          columns={columns}
          data={filteredMadrassaStandards}
          actions={actions}
          loading={loading}
          emptyMessage={t('madrassaStandardPage.empty')}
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
          label={t('madrassaStandardPage.form.standard')}
          value={formData.Standard}
          readOnly={isReadOnly}
          required
          error={errors.Standard}
          onChange={(e) => {
            handleChange('Standard', e.target.value)
            setErrors((prev) => ({ ...prev, Standard: '' }))
          }}
        />
      </Modal>
    </>
  )
}

export default MadrassaStandard