import React, { useEffect, useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import TextInput from '../../../../Common/LayOut/Textinput'
import Modal from '../../../../Common/Modal'


const CasteFormModal = ({
  isOpen,
  mode = 'add',
  initialData = null,
  isSaving = false,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation()

  const [formData, setFormData] = useState({ Caste: '' })
  const [errors, setErrors] = useState({})

  const isReadOnly = mode === 'view'

  /* Sync form whenever the modal opens or the initialData / mode changes */
  useEffect(() => {
    if (isOpen) {
      setFormData({ Caste: initialData?.Caste ?? '' })
      setErrors({})
    }
  }, [isOpen, initialData, mode])

  /* ── Handlers ─────────────────────────────────────────────── */

 const handleChange = useCallback((e) => {
  const value = e.target.value

  setFormData({ Caste: value })

  if (errors.Caste) {
    setErrors((prev) => ({ ...prev, Caste: '' }))
  }
}, [errors.Caste])

  const validate = () => {
    if (!formData.Caste.trim()) {
      setErrors({
        Caste: t('common.validation.required', {
          field: t('castePage.form.caste'),
        }),
      })
      return false
    }
    return true
  }

  const handleSave = () => {
    if (isSaving || !validate()) return
    onSave?.({ Caste: formData.Caste.trim() }, mode)
  }

  /* ── Render ───────────────────────────────────────────────── */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`castePage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('castePage.form.caste')}
        value={formData.Caste}
        readOnly={isReadOnly}
        required
        error={errors.Caste}
        onChange={handleChange}
      />
    </Modal>
  )
}

export default CasteFormModal