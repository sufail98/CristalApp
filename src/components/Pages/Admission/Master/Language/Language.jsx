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
import Modal from '../../../../Common/Modal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const Language = () => {
  const { t } = useTranslation()

  /* ================= STATE ================= */

  const [languages, setLanguages] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('language')
  const [mode, setMode] = useState('add') // add | view | edit
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    Language: '',
  })

  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  const isReadOnly = mode === 'view'

  /* ================= API ================= */

const fetchLanguages = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/languages', {
        branchId: Number(BRANCH_ID),
        userId: null,
      })
      setLanguages(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Error fetching languages:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchLanguages()
  }, [fetchLanguages])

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
    setFormData({ Language: '' })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setFormData({ Language: row.Language })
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

    if (!formData.Language.trim()) {
      setErrors({
        Language: t('common.validation.required', {
          field: t('languagePage.form.language'),
        }),
      })
      return
    }

    setErrors({})

    try {
      setIsSaving(true)

 if (mode === 'add') {
        await axiosInstance.post('/save-language', {
          Language: formData.Language,
          branchId: BRANCH_ID,
          CreatedUser: null,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-language/${selectedRow.LanguageId}`,
          {
            Language: formData.Language,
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
          { item: t('languagePage.title') }
        )
      )

      await fetchLanguages()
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
      text: t('languagePage.confirm.delete', {
        item: t('languagePage.title'),
      }),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-language/${row.LanguageId}`)

      showToast.success(
        t('common.messages.deleteSuccess', {
          item: t('languagePage.title'),
        })
      )

      await fetchLanguages()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredLanguages = languages.filter((item) =>
    item.Language?.toLowerCase().includes(search.toLowerCase())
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
      key: 'Language',
      label: t('languagePage.table.language'),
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
        subTitle={t('languagePage.title')}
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
          data={filteredLanguages}
          actions={actions}
          loading={loading}
          emptyMessage={t('languagePage.empty')}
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
          label={t('languagePage.form.language')}
          value={formData.Language}
          readOnly={isReadOnly}
          required
          error={errors.Language}
          onChange={(e) => {
            handleChange('Language', e.target.value)
            setErrors((prev) => ({ ...prev, Language: '' }))
          }}
        />
      </Modal>
    </>
  )
}

export default Language