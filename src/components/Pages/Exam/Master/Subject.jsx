import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import Navbar from '../../../Common/Navbar'
import ContentTable from '../../../Common/LayOut/ContentTable'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { showToast } from '../../../../utils/toast'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import Modal from '../../../Common/Modal'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

const BRANCH_ID = 1

const Subject = () => {
  const { t } = useTranslation()

  /* ================= STATE ================= */

  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData?.id)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const [formData, setFormData] = useState({
    SubjectName: '',
    ShortName: '',
    Status: true,
  })

  const examApp = apps.find((app) => app.nameKey === 'apps.exam')
  const menus = examApp?.menus || []
  const isReadOnly = mode === 'view'

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('subject')

  /* ================= API ================= */

  const fetchSubjects = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/subjects', { branchId: BRANCH_ID, userId: userId })
      setSubjects(res.data || [])
    } catch (err) {
      console.error('Error fetching subjects:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSubjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ================= MODAL ================= */

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setFormData({
      SubjectName: '',
      ShortName: '',
      Status: true,
    })
    setErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)

    setFormData({
      SubjectName: row.SubjectName || '',
      ShortName: row.ShortName || '',
      Status: row.Status === true || row.Status === 'true' || row.Status === 1,
    })

    setErrors({})
    setIsModalOpen(true)
  }

  const closeModal = () => setIsModalOpen(false)

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}

    if (!formData.SubjectName?.trim())
      newErrors.SubjectName = t('common.validation.required')

    if (!formData.ShortName?.trim())
      newErrors.ShortName = t('common.validation.required')

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return

    if (!validateForm()) return

    if (!userId) {
      showToast.error(t('common.messages.error'))
      return
    }

    try {
      setIsSaving(true)

      const payload = {
        SubjectName: formData.SubjectName,
        ShortName: formData.ShortName,
        Status: formData.Status,
        branchId: BRANCH_ID,
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-subject', {
          ...payload,
          CreatedUser: userId,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-subject/${selectedRow.SubjectId}`,
          {
            ...payload,
            ModifiedUser: userId,
          }
        )
      }

      showToast.success(
        t(
          mode === 'add'
            ? 'common.messages.addSuccess'
            : 'common.messages.updateSuccess',
          { item: t('menus.admission.subject') }
        )
      )

      await fetchSubjects()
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
      await axiosInstance.get(`/delete-subject/${row.SubjectId}`)

      showToast.success(
        t('common.messages.deleteSuccess', { item: t('menus.admission.subject') })
      )
      await fetchSubjects()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH ================= */

  const filteredSubjects = subjects.filter(
    (item) =>
      item.SubjectName?.toLowerCase().includes(search.toLowerCase()) ||
      item.ShortName?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '100px',
    },
    {
      key: 'SubjectName',
      label: t('menus.admission.subject'),
      width: '200px',
    },
    {
      key: 'ShortName',
      label: 'Short Name',
      width: '200px',
    },
    {
      key: 'statusText',
      label: t('common.table.status'),
      width: '200px',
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

  // Map data with SNo and statusText
  const tableData = filteredSubjects.map((item, index) => ({
    ...item,
    SNo: index + 1,
    statusText:
      item.Status === true || item.Status === 'true' || item.Status === 1
        ? t('common.status.active')
        : t('common.status.inactive'),
  }))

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
        pageTitle={t('apps.exam')}
        subTitle={t('menus.admission.subject')}
        actionButtons={canAdd ? [
          { label: t('common.actions.new'), onClick: openAddModal },
        ] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={tableData}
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
          label={t('menus.admission.subject')}
          value={formData.SubjectName}
          readOnly={isReadOnly}
          required
          error={errors.SubjectName}
          onChange={(e) => {
            handleChange('SubjectName', e.target.value)
            setErrors((prev) => ({ ...prev, SubjectName: '' }))
          }}
        />

        <TextInput
          label="Short Name"
          value={formData.ShortName}
          readOnly={isReadOnly}
          required
          error={errors.ShortName}
          onChange={(e) => {
            handleChange('ShortName', e.target.value)
            setErrors((prev) => ({ ...prev, ShortName: '' }))
          }}
        />

        <div className="flex items-center mt-4">
          <input
            type="checkbox"
            checked={formData.Status}
            onChange={(e) => handleChange('Status', e.target.checked)}
            disabled={isReadOnly}
            className="h-4 w-4"
          />
          <label className="ml-2 text-sm">{t('common.status.active')}</label>
        </div>
      </Modal>
    </>
  )
}

export default Subject
