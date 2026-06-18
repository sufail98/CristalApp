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

const PRIORITY_OPTIONS = ['Low', 'Medium', 'High']
const STATUS_OPTIONS = ['Pending', 'Completed', 'Cancelled']
const RECURRENCE_OPTIONS = ['none', 'daily', 'weekly', 'monthly', 'yearly']

const INITIAL_FORM = {
  title: '',
  description: '',
  start_date: '',
  start_time: '',
  end_date: '',
  end_time: '',
  all_day: false,
  recurrence: 'none',
  reminder_before: '',
  priority: 'Medium',
  status: 'Pending',
}

const GeneralReminderForm = () => {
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

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('generalReminder')

  const pageTitle =
    mode === 'add'
      ? t('generalReminderPage.form.addTitle')
      : t('generalReminderPage.form.editTitle')

  /* ========== Sync form when editing ========== */

  useEffect(() => {
    if (mode === 'edit' && editData) {
      setFormData({
        title: editData.title || '',
        description: editData.description || '',
        start_date: editData.start_date
          ? editData.start_date.toString().split(' ')[0].split('T')[0]
          : '',
        start_time: editData.start_time
          ? editData.start_time.slice(0, 5)
          : '',
        end_date: editData.end_date
          ? editData.end_date.toString().split(' ')[0].split('T')[0]
          : '',
        end_time: editData.end_time
          ? editData.end_time.slice(0, 5)
          : '',
        all_day: editData.all_day ?? false,
        recurrence: editData.recurrence || 'none',
        reminder_before: editData.reminder_before ?? '',
        priority: editData.priority || 'Medium',
        status: editData.status || 'Pending',
      })
    }
  }, [mode, editData])

  /* ========== Handlers ========== */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  const handleAllDayToggle = useCallback((e) => {
    setFormData((prev) => ({ ...prev, all_day: e.target.checked }))
  }, [])

  /* ========== Validation ========== */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.title.trim()) {
      newErrors.title = t('common.validation.required', {
        field: t('generalReminderPage.form.title'),
      })
    }

    if (!formData.start_date) {
      newErrors.start_date = t('common.validation.required', {
        field: t('generalReminderPage.form.startDate'),
      })
    }

    if (!formData.end_date) {
      newErrors.end_date = t('common.validation.required', {
        field: t('generalReminderPage.form.endDate'),
      })
    }

    if (formData.start_date && formData.end_date) {
      if (new Date(formData.end_date) < new Date(formData.start_date)) {
        newErrors.end_date = t('generalReminderPage.validation.endDateBeforeStart')
      }
    }

    if (!formData.all_day && !formData.start_time) {
      newErrors.start_time = t('common.validation.required', {
        field: t('generalReminderPage.form.startTime'),
      })
    }

    if (!formData.all_day && !formData.end_time) {
      newErrors.end_time = t('common.validation.required', {
        field: t('generalReminderPage.form.endTime'),
      })
    }

    if (
      formData.reminder_before !== '' &&
      isNaN(Number(formData.reminder_before))
    ) {
      newErrors.reminder_before = t('common.validation.required', {
        field: t('generalReminderPage.form.reminderBefore'),
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, t])

  /* ========== API calls ========== */

  const buildPayload = () => ({
    title: formData.title.trim(),
    description: formData.description.trim(),
    start_date: formData.start_date ? `${formData.start_date} 00:00:00` : '',
    start_time: formData.start_time || null,
    end_date: formData.end_date ? `${formData.end_date} 00:00:00` : '',
    end_time: formData.end_time || null,
    all_day: formData.all_day,
    recurrence: formData.recurrence,
    reminder_before:
      formData.reminder_before !== '' ? Number(formData.reminder_before) : null,
    priority: formData.priority,
    status: formData.status,
    userId: String(userId),
    branchId: BRANCH_ID,
  })

  const createReminder = async () =>
    axiosInstance.post('/general-reminder/store', {
      ...buildPayload(),
      CreatedUser: String(userId),
    })

  const updateReminder = async () =>
    axiosInstance.post(`/general-reminder/update/${id}`, {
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
        await createReminder()
        showToast.success(t('generalReminderPage.toast.added'))
      } else {
        await updateReminder()
        showToast.success(t('generalReminderPage.toast.updated'))
      }

      navigate('/settings/general-reminder')
    } catch (err) {
      console.error('Save general reminder failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('generalReminderPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => navigate('/settings/general-reminder')

  /* ========== Shared select class ========== */

  const selectClass = (errorKey) =>
    `w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800
     focus:outline-none focus:ring-1 focus:ring-blue-500
     ${errors[errorKey] ? 'border-red-500' : 'border-gray-300'}`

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

      {/* ── Navbar with Close + Save in action buttons ── */}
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
          ...( (mode === 'edit' ? canEdit : canAdd) ? [{
  label: isSaving
    ? t('common.actions.saving')
    : mode === 'edit'
    ? t('common.actions.update')
    : t('common.actions.save'),
  onClick: handleSave,
  icon: <FaSave size={14} />,
  disabled: isSaving,
}] : []),
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">

          {/* Card Header */}
          {/* <div className="flex items-center px-5 py-3 border-b border-gray-200 shrink-0">
            <h2 className="text-sm font-semibold text-gray-800">{pageTitle}</h2>
          </div> */}

          {/* Form Body */}
          <div className="flex-1 overflow-auto px-5 py-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* ── Title (full width) ── */}
              <div className="md:col-span-2">
                <TextInput
                  label={t('generalReminderPage.form.title')}
                  value={formData.title}
                  required
                  error={errors.title}
                  onChange={(e) => handleChange('title', e.target.value)}
                />
              </div>

              {/* ── Description (full width) ── */}
              <div className="md:col-span-2 flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('generalReminderPage.form.description')}
                </label>
                <textarea
                  value={formData.description}
                  rows={3}
                  onChange={(e) => handleChange('description', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm
                             focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                />
              </div>

              {/* ── All Day toggle (full width) ── */}
              <div className="md:col-span-2 flex items-center gap-3">
                <input
                  id="all_day"
                  type="checkbox"
                  checked={formData.all_day}
                  onChange={handleAllDayToggle}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
                <label
                  htmlFor="all_day"
                  className="text-xs font-medium text-gray-600 cursor-pointer select-none"
                >
                  {t('generalReminderPage.form.allDay')}
                </label>
              </div>

              {/* ── Start Date ── */}
              <TextInput
                label={t('generalReminderPage.form.startDate')}
                value={formData.start_date}
                required
                type="date"
                error={errors.start_date}
                onChange={(e) => handleChange('start_date', e.target.value)}
              />

              {/* ── Start Time ── */}
              <TextInput
                label={t('generalReminderPage.form.startTime')}
                value={formData.start_time}
                required={!formData.all_day}
                type="time"
                error={errors.start_time}
                onChange={(e) => handleChange('start_time', e.target.value)}
              />

              {/* ── End Date ── */}
              <TextInput
                label={t('generalReminderPage.form.endDate')}
                value={formData.end_date}
                required
                type="date"
                error={errors.end_date}
                onChange={(e) => handleChange('end_date', e.target.value)}
              />

              {/* ── End Time ── */}
              <TextInput
                label={t('generalReminderPage.form.endTime')}
                value={formData.end_time}
                required={!formData.all_day}
                type="time"
                error={errors.end_time}
                onChange={(e) => handleChange('end_time', e.target.value)}
              />

              {/* ── Recurrence ── */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('generalReminderPage.form.recurrence')}
                </label>
                <select
                  value={formData.recurrence}
                  onChange={(e) => handleChange('recurrence', e.target.value)}
                  className={selectClass('recurrence')}
                >
                  {RECURRENCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {t(`generalReminderPage.recurrence.${opt}`)}
                    </option>
                  ))}
                </select>
                {errors.recurrence && (
                  <span className="text-xs text-red-500">{errors.recurrence}</span>
                )}
              </div>

              {/* ── Reminder Before ── */}
              <TextInput
                label={t('generalReminderPage.form.reminderBefore')}
                value={formData.reminder_before}
                type="number"
                min="0"
                step="1"
                placeholder={t('generalReminderPage.form.reminderBeforePlaceholder')}
                error={errors.reminder_before}
                onChange={(e) => handleChange('reminder_before', e.target.value)}
              />

              {/* ── Priority ── */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('generalReminderPage.form.priority')}
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => handleChange('priority', e.target.value)}
                  className={selectClass('priority')}
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {t(`generalReminderPage.priority.${opt.toLowerCase()}`)}
                    </option>
                  ))}
                </select>
                {errors.priority && (
                  <span className="text-xs text-red-500">{errors.priority}</span>
                )}
              </div>

              {/* ── Status ── */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('generalReminderPage.form.status')}
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                  className={selectClass('status')}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {t(`generalReminderPage.status.${opt.toLowerCase()}`)}
                    </option>
                  ))}
                </select>
                {errors.status && (
                  <span className="text-xs text-red-500">{errors.status}</span>
                )}
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

export default GeneralReminderForm