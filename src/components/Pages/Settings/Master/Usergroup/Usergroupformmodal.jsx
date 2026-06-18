import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = {
  usergroupName: '',
  activeStatus: 1,
}

const UserGroupFormModal = ({
  isOpen,
  mode = 'add',
  editData = null,
  branchId = 1,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const isReadOnly = mode === 'view'

  /* ========== Sync form when modal opens / editData changes ========== */

  useEffect(() => {
    if (!isOpen) return

    if (mode === 'edit' && editData) {
      setFormData({
        usergroupName: editData.usergroupName || '',
        activeStatus: editData.activeStatus ?? 1,
      })
    } else {
      setFormData(INITIAL_FORM)
    }

    setErrors({})
  }, [isOpen, mode, editData])

  /* ========== Handlers ========== */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  /* ========== Validation ========== */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.usergroupName.trim()) {
      newErrors.usergroupName = t('common.validation.required', {
        field: t('userGroupPage.form.name'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createUserGroup = async () => {
    return axiosInstance.post('/save-user-group', {
      usergroupName: formData.usergroupName.trim(),
      activeStatus: formData.activeStatus,
      CreatedUser: String(userId),
    })
  }

  const updateUserGroup = async () => {
    const id = editData?.usergroupId || editData?.id
    return axiosInstance.post(`/update-user-group/${id}`, {
      usergroupName: formData.usergroupName.trim(),
      activeStatus: formData.activeStatus,
      ModifiedUser: String(userId),
    })
  }

  /* ========== Save ========== */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createUserGroup()
        showToast.success(t('userGroupPage.toast.added'))
      }

      if (mode === 'edit') {
        await updateUserGroup()
        showToast.success(t('userGroupPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save user group failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('userGroupPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`userGroupPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('userGroupPage.form.name')}
        value={formData.usergroupName}
        readOnly={isReadOnly}
        required
        error={errors.usergroupName}
        onChange={(e) => handleChange('usergroupName', e.target.value)}
      />

      {/* Active Status Toggle */}
      {!isReadOnly && (
        <div className="flex items-center gap-3 mt-2">
          <label className="text-sm font-medium text-gray-700">
            {t('userGroupPage.form.status')}
          </label>
          <button
            type="button"
            onClick={() =>
              handleChange('activeStatus', formData.activeStatus === 1 ? 0 : 1)
            }
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
              formData.activeStatus === 1 ? 'bg-green-500' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                formData.activeStatus === 1 ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
          <span className="text-sm text-gray-500">
            {formData.activeStatus === 1
              ? t('common.status.active')
              : t('common.status.inactive')}
          </span>
        </div>
      )}
    </Modal>
  )
}

export default UserGroupFormModal