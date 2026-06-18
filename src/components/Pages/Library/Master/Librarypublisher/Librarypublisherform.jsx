import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import { FaSave, FaTimes } from 'react-icons/fa'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const INITIAL_FORM = {
  PublisherName: '',
  Address: '',
  Phone: '',
  email: '',
  Narration: '',
}

const LibraryPublisherForm = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const mode = id ? 'edit' : 'add'
  const editData = location.state?.editData || null

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const settingsApp = apps.find((app) => app.url === '/settings')
  const menus = settingsApp?.menus || []

  const {
    canAdd,
    canEdit,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('libraryPublisher')

  const pageTitle =
    mode === 'add'
      ? t('libraryPublisherPage.form.addTitle')
      : t('libraryPublisherPage.form.editTitle')

  /* ========== Sync form when editing ========== */

  useEffect(() => {
    if (mode === 'edit' && editData) {
      setFormData({
        PublisherName: editData.PublisherName || '',
        Address: editData.Address || '',
        Phone: editData.Phone || '',
        email: editData.email || '',
        Narration: editData.Narration || '',
      })
    }
  }, [mode, editData])

  /* ========== Handlers ========== */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  /* ========== Validation ========== */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.PublisherName.trim()) {
      newErrors.PublisherName = t('common.validation.required', {
        field: t('libraryPublisherPage.form.publisherName'),
      })
    }

    if (!formData.Address.trim()) {
      newErrors.Address = t('common.validation.required', {
        field: t('libraryPublisherPage.form.address'),
      })
    }

    if (!formData.Phone.trim()) {
      newErrors.Phone = t('common.validation.required', {
        field: t('libraryPublisherPage.form.phone'),
      })
    } else if (!/^\d{7,15}$/.test(formData.Phone.trim())) {
      newErrors.Phone = t('libraryPublisherPage.validation.invalidPhone')
    }

    if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = t('libraryPublisherPage.validation.invalidEmail')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const buildPayload = () => ({
    PublisherName: formData.PublisherName.trim(),
    Address: formData.Address.trim(),
    Phone: formData.Phone.trim(),
    email: formData.email.trim(),
    Narration: formData.Narration.trim(),
    branchId: BRANCH_ID,
  })

  const createPublisher = async () =>
    axiosInstance.post('/save-librarypublisher', {
      ...buildPayload(),
      CreatedUser: String(userId),
    })

  const updatePublisher = async () =>
    axiosInstance.post(`/update-librarypublisher/${id}`, {
      ...buildPayload(),
      ModifiedUser: String(userId),
    })

  /* ========== Save ========== */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createPublisher()
        showToast.success(t('libraryPublisherPage.toast.added'))
      } else {
        await updatePublisher()
        showToast.success(t('libraryPublisherPage.toast.updated'))
      }

      navigate('/library/master/library-publisher')
    } catch (err) {
      console.error('Save library publisher failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('libraryPublisherPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => navigate('/library/master/library-publisher')

  /* ========== Render ========== */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <div className="flex flex-col h-screen overflow-hidden">

      {/* ── Navbar ── */}
      <Navbar
        menus={menus}
        pageTitle={t('apps.settings')}
        subTitle={pageTitle}
        actionButtons={[
          {
            label: t('common.actions.close'),
            onClick: handleCancel,
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...((mode === 'edit' ? canEdit : canAdd)
            ? [
                {
                  label: isSaving
                    ? t('common.actions.saving')
                    : mode === 'edit'
                    ? t('common.actions.update')
                    : t('common.actions.save'),
                  onClick: handleSave,
                  icon: <FaSave size={14} />,
                  disabled: isSaving,
                },
              ]
            : []),
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">

          {/* Form Body */}
          <div className="flex-1 overflow-auto px-5 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* ── Publisher Name (full width) ── */}
              <div className="md:col-span-2">
                <TextInput
                  label={t('libraryPublisherPage.form.publisherName')}
                  value={formData.PublisherName}
                  required
                  error={errors.PublisherName}
                  onChange={(e) => handleChange('PublisherName', e.target.value)}
                />
              </div>

              {/* ── Address (full width) ── */}
              <div className="md:col-span-2 flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryPublisherPage.form.address')}
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <textarea
                  value={formData.Address}
                  rows={3}
                  onChange={(e) => handleChange('Address', e.target.value)}
                  className={`border rounded px-2 py-1.5 text-sm focus:outline-none focus:ring-1
                    focus:ring-blue-500 resize-none
                    ${errors.Address ? 'border-red-500' : 'border-gray-300'}`}
                />
                {errors.Address && (
                  <span className="text-xs text-red-500">{errors.Address}</span>
                )}
              </div>

              {/* ── Phone ── */}
              <TextInput
                label={t('libraryPublisherPage.form.phone')}
                value={formData.Phone}
                required
                type="tel"
                error={errors.Phone}
                onChange={(e) => handleChange('Phone', e.target.value)}
              />

              {/* ── Email ── */}
              <TextInput
                label={t('libraryPublisherPage.form.email')}
                value={formData.email}
                type="email"
                error={errors.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />

              {/* ── Narration (full width) ── */}
              <div className="md:col-span-2 flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryPublisherPage.form.narration')}
                </label>
                <textarea
                  value={formData.Narration}
                  rows={3}
                  onChange={(e) => handleChange('Narration', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm
                             focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                />
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

export default LibraryPublisherForm