import React, { useState, useEffect, useCallback } from 'react'
import { FaSave, FaTimes } from 'react-icons/fa'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import TextInput from '../../../../Common/LayOut/Textinput'
const BRANCH_ID = 1

const INITIAL_FORM = {
  OrderNo: '',
  ScholasticActivities: '',
  Part: '',
  Weightage: '',
  
}

const ScholasticActivitiesModal = ({
  isOpen,
  mode,
  selectedRow,
  onClose,
  refresh,
  userId,
}) => {
  const [formData, setFormData] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  /* ========== Sync form when editing ========== */
  useEffect(() => {
    if (isOpen) {
      if (mode === 'edit' && selectedRow) {
        setFormData({
          OrderNo: selectedRow.OrderNo ?? '',
          ScholasticActivities: selectedRow.ScholasticActivities || '',
          Part: selectedRow.Part || '',
          Weightage: selectedRow.Weightage ?? '',
        })
      } else {
        setFormData(INITIAL_FORM)
      }
      setErrors({})
    }
  }, [isOpen, mode, selectedRow])

  /* ========== Handlers ========== */
  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  /* ========== Validation ========== */
  const validate = useCallback(() => {
    const newErrors = {}

    if (!String(formData.OrderNo).trim()) {
      newErrors.OrderNo = 'Order No is required.'
    } else if (isNaN(Number(formData.OrderNo))) {
      newErrors.OrderNo = 'Order No must be a number.'
    }

    if (!formData.ScholasticActivities.trim()) {
      newErrors.ScholasticActivities = 'Scholastic Activity is required.'
    }

    if (!formData.Part.trim()) {
      newErrors.Part = 'Part is required.'
    }

    if (formData.Weightage === '' || formData.Weightage === null) {
      newErrors.Weightage = 'Weightage is required.'
    } else if (isNaN(Number(formData.Weightage))) {
      newErrors.Weightage = 'Weightage must be a number.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  /* ========== Payload ========== */
 const buildPayload = () => ({
  OrderNo: String(formData.OrderNo),
  ScholasticActivities: formData.ScholasticActivities.trim(),
  Part: formData.Part.trim(),
  Weightage: Number(formData.Weightage),
  userId: String(userId),
  branchId: BRANCH_ID,        // ← add this
})

  /* ========== Save ========== */
  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
    console.log("🚀 Save triggered")
    console.log("🧾 Mode:", mode)
    console.log("👤 User ID:", userId)

    const payload = {
      ...buildPayload(),
      ...(mode === 'add'
        ? { CreatedUser: String(userId) }
        : { ModifiedUser: String(userId) }),
    }

    console.log("📦 Payload being sent:", payload)
      setIsSaving(true)

      if (mode === 'add') {
        await axiosInstance.post('/save-examscholasticactivities', {
            
          ...buildPayload(),
          CreatedUser: String(userId),
        })
        showToast.success('Scholastic Activity added successfully')
      } else {
        await axiosInstance.post(
          `/update-examscholasticactivities/${selectedRow.ScholasticActivitiesId}`,
          {
            ...buildPayload(),
            ModifiedUser: String(userId),
          }
        )
        showToast.success('Scholastic Activity updated successfully')
      }

      refresh()
      onClose()
    } catch (err) {
      console.error('Save failed:', err)
      const serverMsg =
        err?.response?.data?.message || 'An error occurred. Please try again.'
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  /* ========== Render ========== */
  if (!isOpen) return null

  const pageTitle =
    mode === 'add' ? 'Add Scholastic Activity' : 'Edit Scholastic Activity'

  return (
    /* Backdrop */
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4 flex flex-col overflow-hidden">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 shrink-0">
          <h2 className="text-sm font-semibold text-gray-800">{pageTitle}</h2>
          <button
            onClick={onClose}
            disabled={isSaving}
            className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
          >
            <FaTimes size={14} />
          </button>
        </div>

        {/* ── Form Body ── */}
        <div className="px-5 py-4 overflow-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Order No */}
            <TextInput
              label="Order No"
              value={formData.OrderNo}
              required
              type="number"
              min="1"
              step="1"
              error={errors.OrderNo}
              onChange={(e) => handleChange('OrderNo', e.target.value)}
            />

            {/* Weightage */}
            <TextInput
              label="Weightage"
              value={formData.Weightage}
              required
              type="number"
              min="0"
              step="0.01"
              error={errors.Weightage}
              onChange={(e) => handleChange('Weightage', e.target.value)}
            />

            {/* Scholastic Activity (full width) */}
            <div className="md:col-span-2">
              <TextInput
                label="Scholastic Activity"
                value={formData.ScholasticActivities}
                required
                error={errors.ScholasticActivities}
                onChange={(e) =>
                  handleChange('ScholasticActivities', e.target.value)
                }
              />
            </div>

            {/* Part (full width) */}
            <div className="md:col-span-2">
              <TextInput
                label="Part"
                value={formData.Part}
                required
                error={errors.Part}
                onChange={(e) => handleChange('Part', e.target.value)}
              />
            </div>

          </div>
        </div>

        {/* ── Footer Buttons ── */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-gray-200 shrink-0">
          <button
            onClick={onClose}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-1.5 text-sm rounded border border-gray-300
                       text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <FaTimes size={12} />
            Close
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-1.5 text-sm rounded
                       bg-blue-600 hover:bg-blue-700 text-white transition-colors disabled:opacity-50"
          >
            <FaSave size={12} />
            {isSaving ? 'Saving…' : mode === 'edit' ? 'Update' : 'Save'}
          </button>
        </div>

      </div>
    </div>
  )
}

export default ScholasticActivitiesModal