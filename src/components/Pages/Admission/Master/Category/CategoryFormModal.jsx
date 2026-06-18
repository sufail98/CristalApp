import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import TextInput from '../../../../Common/LayOut/Textinput'
import Modal from '../../../../Common/Modal'

/**
 * CategoryFormModal
 *
 * A fully self-contained, reusable modal for Add / Edit / View of a Category record.
 *
 * Props
 * ─────
 * @param {boolean}             isOpen       - Controls modal visibility.
 * @param {'add'|'edit'|'view'} mode         - Drives title, read-only state, and save logic.
 * @param {object|null}         initialData  - Row data for edit/view { ReligionCategory: '...' }.
 *                                             Pass null / undefined for add.
 * @param {boolean}             isSaving     - Disables save button while the parent awaits API.
 * @param {function}            onClose      - Called when the modal should close.
 * @param {function}            onSave       - Called with ({ ReligionCategory }, mode) when valid.
 */
const CategoryFormModal = ({
  isOpen,
  mode = 'add',
  initialData = null,
  isSaving = false,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation()

  const [formData, setFormData] = useState({ ReligionCategory: '' })
  const [errors, setErrors] = useState({})

  const isReadOnly = mode === 'view'

  /* Sync form whenever the modal opens or initialData / mode changes */
  useEffect(() => {
    if (isOpen) {
      setFormData({ ReligionCategory: initialData?.ReligionCategory ?? '' })
      setErrors({})
    }
  }, [isOpen, initialData, mode])

  /* ── Handlers ─────────────────────────────────────────────── */

  const handleChange = (e) => {
    const value = e.target.value
    setFormData({ ReligionCategory: value })
    if (errors.ReligionCategory)
      setErrors((prev) => ({ ...prev, ReligionCategory: '' }))
  }

  const validate = () => {
    if (!formData.ReligionCategory.trim()) {
      setErrors({
        ReligionCategory: t('common.validation.required', {
          field: t('categoryPage.form.category'),
        }),
      })
      return false
    }
    return true
  }

  const handleSave = () => {
    if (isSaving || !validate()) return
    onSave?.({ ReligionCategory: formData.ReligionCategory.trim() }, mode)
  }

  /* ── Title helper ─────────────────────────────────────────── */

  const modalTitle =
    mode === 'add'
      ? t('common.actions.new')
      : mode === 'edit'
      ? t('common.actions.edit')
      : t('common.actions.view')

  /* ── Render ───────────────────────────────────────────────── */

  return (
    <Modal
      isOpen={isOpen}
      title={modalTitle}
      mode={mode}
      isSaving={isSaving}
      onClose={onClose}
      onSave={handleSave}
    >
      <TextInput
        label={t('categoryPage.form.category')}
        value={formData.ReligionCategory}
        readOnly={isReadOnly}
        required
        error={errors.ReligionCategory}
        onChange={handleChange}
      />
    </Modal>
  )
}

export default CategoryFormModal