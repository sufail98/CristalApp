import React, { useState, useEffect, useCallback } from 'react'
import { useSelector } from 'react-redux'
import TextInput from '../../../Common/LayOut/Textinput'
import Dropdown from '../../../Common/LayOut/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'

const BRANCH_ID = 1

const TYPE_OPTIONS = [
  { label: 'Addition',   value: 'Addition' },
  { label: 'Deduction', value: 'Deduction' },
]

const defaultForm = { payheadName: '', type: '', narration: '' }

const PayheadFormModal = ({ isOpen, mode, editData, onClose, onSuccess }) => {
  const { userData } = useSelector((state) => state.auth)
  const isEdit = mode === 'edit'

  const [formData, setFormData] = useState(defaultForm)
  const [errors, setErrors]     = useState({})
  const [loading, setLoading]   = useState(false)

  /* ── Populate form on edit ── */
  useEffect(() => {
    if (isOpen && isEdit && editData) {
      setFormData({
        payheadName: editData.payheadName || '',
        type:        editData.type        || '',
        narration:   editData.narration   || '',
      })
      setErrors({})
    } else if (isOpen && !isEdit) {
      setFormData(defaultForm)
      setErrors({})
    }
  }, [isOpen, isEdit, editData])

  const handleChange = useCallback((field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev)  => ({ ...prev, [field]: '' }))
  }, [])

  const validate = useCallback(() => {
    const e = {}
    if (!formData.payheadName?.trim()) e.payheadName = 'Payhead name is required'
    if (!formData.type)                e.type        = 'Type is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }, [formData])

  const handleSave = useCallback(async () => {
    if (!validate()) return
    setLoading(true)
    try {
      const payload = {
        payheadName: formData.payheadName.trim(),
        type:        formData.type,
        narration:   formData.narration.trim(),
        branchId:    BRANCH_ID,
        ...(isEdit
          ? { ModifiedUser: String(userData?.id || 'admin') }
          : { CreatedUser:  String(userData?.id || 'admin') }),
      }

      if (isEdit) {
        await axiosInstance.post(`/update-payhead/${editData.payheadId}`, payload)
        showToast.success('Updated successfully')
      } else {
        await axiosInstance.post('/save-payhead', payload)
        showToast.success('Saved successfully')
      }
      onSuccess()
      onClose()
    } catch (err) {
      console.error('Save failed:', err)
      setErrors((prev) => ({ ...prev, submit: err?.response?.data?.message || 'Save failed.' }))
    } finally {
      setLoading(false)
    }
  }, [validate, formData, isEdit, editData, userData, onSuccess, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-800">
            {isEdit ? 'Edit Pay Head' : 'New Pay Head'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg leading-none">×</button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-3">
          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded">
              <p className="text-xs text-red-600">{errors.submit}</p>
            </div>
          )}

          <TextInput
            label="Payhead Name"
            value={formData.payheadName}
            onChange={(e) => handleChange('payheadName', e.target.value)}
            required
            error={errors.payheadName}
            placeholder="Enter payhead name"
            size="sm"
          />

          <Dropdown
            label="Type"
            options={TYPE_OPTIONS}
            value={formData.type}
            onChange={(val) => handleChange('type', val)}
            placeholder="Select Type"
            required
            error={errors.type}
            size="sm"
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Narration</label>
            <textarea
              value={formData.narration}
              onChange={(e) => handleChange('narration', e.target.value)}
              placeholder="Enter narration"
              rows={3}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md resize-none
                         placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 py-3 border-t border-gray-200">
          <button
            onClick={onClose}
            disabled={loading}
            className="px-4 py-1.5 text-sm border border-gray-300 rounded-md text-gray-600
                       hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-4 py-1.5 text-sm bg-blue-600 text-white rounded-md
                       hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
          >
            {loading && (
              <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            )}
            {loading ? (isEdit ? 'Updating...' : 'Saving...') : (isEdit ? 'Update' : 'Save')}
          </button>
        </div>
      </div>
    </div>
  )
}

export default PayheadFormModal