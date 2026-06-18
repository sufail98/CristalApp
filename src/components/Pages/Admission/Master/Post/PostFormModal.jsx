import React, { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const INITIAL_FORM = { Post: '', PinCode: '' }

const PostFormModal = ({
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
        Post: editData.Post || '',
        PinCode: editData.PinCode || '',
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

    if (!formData.Post.trim()) {
      newErrors.Post = t('common.validation.required', {
        field: t('postPage.form.post'),
      })
    }

    if (!formData.PinCode.trim()) {
      newErrors.PinCode = t('common.validation.required', {
        field: t('postPage.form.pinCode'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const createPost = async () => {
    return axiosInstance.post('/save-post', {
      Post: formData.Post.trim(),
      PinCode: formData.PinCode.trim(),
      branchId,
      CreatedUser: Number(userId),
    })
  }

  const updatePost = async () => {
    const id = editData?.PostId || editData?.id
    return axiosInstance.post(`/update-post/${id}`, {
      Post: formData.Post.trim(),
      PinCode: formData.PinCode.trim(),
      branchId,
      ModifiedUser: Number(userId),
    })
  }

  /* ========== Save ========== */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      if (mode === 'add') {
        await createPost()
        showToast.success(t('postPage.toast.added'))
      }

      if (mode === 'edit') {
        await updatePost()
        showToast.success(t('postPage.toast.updated'))
      }

      onSuccess?.()
      onClose()
    } catch (err) {
      console.error('Save post failed:', err)

      const serverMsg =
        err?.response?.data?.message || t('postPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`postPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <div className="space-y-4">
        <TextInput
          label={t('postPage.form.post')}
          value={formData.Post}
          readOnly={isReadOnly}
          required
          error={errors.Post}
          onChange={(e) => handleChange('Post', e.target.value)}
        />

        <TextInput
          label={t('postPage.form.pinCode')}
          value={formData.PinCode}
          readOnly={isReadOnly}
          required
          error={errors.PinCode}
          onChange={(e) => handleChange('PinCode', e.target.value)}
        />
      </div>
    </Modal>
  )
}

export default PostFormModal