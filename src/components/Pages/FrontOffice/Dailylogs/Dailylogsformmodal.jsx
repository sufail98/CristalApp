import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { apps } from '../../../../utils/menuData'

const INITIAL_FORM = {
  log_date:   '',
  notes:      '',
  created_by: '',
}

const DailyLogsFormModal = ({ mode: modeProp }) => {
  const { dailyLogId } = useParams()
  const navigate       = useNavigate()
  const { t }          = useTranslation()

  const mode       = modeProp || (dailyLogId ? 'edit' : 'add')
  const isReadOnly = mode === 'view'

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const branchId = useSelector(
    (state) => state.auth?.userData?.branchId || state.auth?.user?.branchId || 1
  )

  const { canAdd, canEdit, message,
          loading: permLoading, fetched: permFetched } = usePermission('dailylog')

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  const [formData, setFormData]   = useState(INITIAL_FORM)
  const [errors, setErrors]       = useState({})
  const [isSaving, setIsSaving]   = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  /* ─── Fetch existing record for edit ─── */

  useEffect(() => {
    if (!dailyLogId) {
      setFormData(INITIAL_FORM)
      setErrors({})
      return
    }

    const fetchRecord = async () => {
      try {
        setIsLoading(true)
        const res  = await axiosInstance.get(`/dailylogs-byid/${dailyLogId}`)
        const data = res.data?.data || res.data || {}

        setFormData({
          log_date:   data.log_date
            ? data.log_date.split('T')[0]
            : '',
          notes:      data.notes      || '',
          created_by: data.created_by || '',
        })
      } catch (err) {
        console.error('Failed to fetch daily log:', err)
        showToast.error('Failed to load daily log details')
        navigate('/frontoffice/daily-logs/report')
      } finally {
        setIsLoading(false)
      }
    }

    fetchRecord()
    setErrors({})
  }, [dailyLogId, navigate])

  /* ─── Generic field handler ─── */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev)  => ({ ...prev, [key]: '' }))
  }, [])

  /* ─── Validation ─── */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.log_date.trim())
      newErrors.log_date = 'Log Date is required'

    if (!formData.notes.trim())
      newErrors.notes = 'Notes is required'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData])

  /* ─── Save ─── */

  const handleSave = async () => {
    if (isSaving) return
    if (!validate()) return

    try {
      setIsSaving(true)

      const basePayload = {
        log_date:   formData.log_date.trim(),
        notes:      formData.notes.trim(),
        created_by: formData.created_by.trim(),
        branchId:   String(branchId),
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-dailylogs', {
          ...basePayload,
          CreatedUser: String(userId),
        })
        showToast.success(t('dailyLogsPage.toast.added'))
      } else {
        if (!dailyLogId) {
          showToast.error('Daily Log ID is missing')
          return
        }
        await axiosInstance.post(`/update-dailylogs/${dailyLogId}`, {
          ...basePayload,
          ModifiedUser: String(userId),
        })
        showToast.success(t('dailyLogsPage.toast.updated'))
      }

      navigate('/frontoffice/daily-logs/report')
    } catch (err) {
      console.error('Save daily log failed:', err)
      showToast.error(err?.response?.data?.message || t('dailyLogsPage.toast.error'))
    } finally {
      setIsSaving(false)
    }
  }

  const pageTitle =
    mode === 'add'  ? 'New Daily Log'  :
    mode === 'edit' ? 'Edit Daily Log' : 'View Daily Log'

  /* ─── Permission Gates ─── */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (mode === 'add'  && !canAdd)  return <NoAccess message={message.view} />
  if (mode === 'edit' && !canEdit) return <NoAccess message={message.view} />

  /* ─── Render ─── */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle={pageTitle}
        actionButtons={
          isReadOnly
            ? [
                {
                  label:   'Back',
                  onClick: () => navigate('/frontoffice/daily-logs/report'),
                  variant: 'outline',
                },
              ]
            : [
                {
                  label:    isSaving ? 'Saving...' : mode === 'edit' ? 'Update' : 'Save',
                  onClick:  handleSave,
                  disabled: isSaving || isLoading,
                  variant:  'primary',
                },
                {
                  label:   'Cancel',
                  onClick: () => navigate('/frontoffice/daily-logs/report'),
                  variant: 'outline',
                },
              ]
        }
      />

      {/* ─── Form body ─── */}
      <div className="p-6 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <svg className="w-8 h-8 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle
                className="opacity-25"
                cx="12" cy="12" r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v8H4z"
              />
            </svg>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-3xl mx-auto">
            <div className="flex flex-col space-y-3">

              {/* Log Date */}
              <div className="grid grid-cols-[110px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Log Date <span className="text-red-500">*</span></label>
                <div className="w-1/2">
                  <TextInput type="date" value={formData.log_date} readOnly={isReadOnly} required error={errors.log_date} onChange={(e) => handleChange('log_date', e.target.value)} />
                </div>
              </div>

              {/* Notes */}
              <div className="grid grid-cols-[110px_1fr] items-start gap-0">
                <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>Notes <span className="text-red-500">*</span></label>
                <div className="w-3/4">
                  {isReadOnly ? (
                    <p className="text-sm text-gray-800 px-2 py-1.5 whitespace-pre-wrap">{formData.notes || '-'}</p>
                  ) : (
                    <>
                      <textarea value={formData.notes} onChange={(e) => handleChange('notes', e.target.value)} rows={4} placeholder="Enter notes" className={`w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white resize-none ${errors.notes ? 'border-red-400' : 'border-gray-300'}`} />
                      {errors.notes && <p className="text-xs text-red-500 mt-1">{errors.notes}</p>}
                    </>
                  )}
                </div>
              </div>

            </div>{/* /flex */}
          </div>
        )}
      </div>
    </>
  )
}

export default DailyLogsFormModal