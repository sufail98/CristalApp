import React, { useEffect, useState } from 'react'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'

const BRANCH_ID = 1

const ScholasticTermModal = ({
  isOpen,
  onClose,
  mode,
  selectedRow,
  refresh,
  userId,
}) => {
  const [formData, setFormData] = useState({
    ExamScholasticTermName: '',
    Status: true,
  })

  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (mode === 'edit' && selectedRow) {
      setFormData({
        ExamScholasticTermName:
          selectedRow.ExamScholasticTermName || '',
        Status:
          selectedRow.Status === true ||
          selectedRow.Status === 1 ||
          selectedRow.Status === 'true',
      })
    } else {
      setFormData({
        ExamScholasticTermName: '',
        Status: true,
      })
    }
  }, [mode, selectedRow])

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
  }

  const validate = () => {
    const err = {}
    if (!formData.ExamScholasticTermName.trim()) {
      err.ExamScholasticTermName = 'Required'
    }
    setErrors(err)
    return Object.keys(err).length === 0
  }

  const handleSave = async () => {
    if (!validate()) return

    try {
      setIsSaving(true)

      const payload = {
        ExamScholasticTermName: formData.ExamScholasticTermName,
        Status: formData.Status,
        branchId: BRANCH_ID,
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-examscholasticterms', {
          ...payload,
          CreatedUser: userId,
        })
      }

      if (mode === 'edit') {
        await axiosInstance.post(
          `/update-examscholasticterms/${selectedRow.ExamScholasticTermId}`,
          {
            ...payload,
            ModifiedUser: userId,
          }
        )
      }

      showToast.success('Saved successfully')
      refresh()
      onClose()
    } catch (err) {
      console.error(err)
      showToast.error('Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      title={mode === 'add' ? 'New Term' : 'Edit Term'}
      onClose={onClose}
      onSave={handleSave}
      isSaving={isSaving}
    >
      <TextInput
        label="Scholastic Term"
        value={formData.ExamScholasticTermName}
        required
        error={errors.ExamScholasticTermName}
        onChange={(e) =>
          handleChange('ExamScholasticTermName', e.target.value)
        }
      />

      <div className="flex items-center mt-4">
        <input
          type="checkbox"
          checked={formData.Status}
          onChange={(e) => handleChange('Status', e.target.checked)}
        />
        <label className="ml-2">Active</label>
      </div>
    </Modal>
  )
}

export default ScholasticTermModal