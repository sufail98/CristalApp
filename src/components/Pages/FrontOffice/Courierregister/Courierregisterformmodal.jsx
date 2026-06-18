import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import SearchableSelect from '../../../Common/Dropdown'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { apps } from '../../../../utils/menuData'

const INITIAL_FORM = {
  sender_name:     '',
  courier_company: '',
  tracking_number: '',
  received_date:   '',
  received_by:     '',
  delivered_to:    '',
  status:          '',
  remarks:         '',
}

const STATUS_OPTIONS = ['Collected', 'Delivered']

const CourierRegisterFormModal = ({ mode: modeProp }) => {
  const { courierId } = useParams()
  const navigate      = useNavigate()

  const mode = modeProp || (courierId ? 'edit' : 'add')
  const isReadOnly = mode === 'view'

  const userId = useSelector(
    (state) => state.auth?.userData?.id || state.auth?.user?.userId || ''
  )
  const branchId = useSelector(
    (state) => state.auth?.userData?.branchId || state.auth?.user?.branchId || 1
  )

  const { canAdd, canEdit, canView, message,
          loading: permLoading, fetched: permFetched } = usePermission('courier')

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  const [formData, setFormData]   = useState(INITIAL_FORM)
  const [errors, setErrors]       = useState({})
  const [isSaving, setIsSaving]   = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [staffList, setStaffList] = useState([])

  /* ─── Fetch Staff ─── */

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const res = await axiosInstance.post(`/employees`, {
  branchId: Number(branchId),
  userId: Number(userId),
})
        const data = res?.data || []
        setStaffList(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error('Failed to fetch staff:', err)
      }
    }
    fetchStaff()
  }, [branchId])

  /* ─── Fetch existing record for edit / view ─── */

  useEffect(() => {
    if (!courierId) {
      setFormData(INITIAL_FORM)
      setErrors({})
      return
    }

    const fetchRecord = async () => {
      try {
        setIsLoading(true)
        const res  = await axiosInstance.get(`/couriersregister-byid/${courierId}`)
        const data = res.data?.data || res.data || {}

        setFormData({
          sender_name:     data.sender_name     || '',
          courier_company: data.courier_company || '',
          tracking_number: data.tracking_number || '',
          received_date:   data.received_date
            ? data.received_date.split('T')[0]
            : '',
          received_by:  data.received_by  || '',
          delivered_to: data.delivered_to || '',
          status:       data.status       || '',
          remarks:      data.remarks      || '',
        })
      } catch (err) {
        console.error('Failed to fetch courier record:', err)
        showToast.error('Failed to load courier details')
        navigate('/frontoffice/courier-register-report')
      } finally {
        setIsLoading(false)
      }
    }

    fetchRecord()
    setErrors({})
  }, [courierId, navigate])

  /* ─── Generic field handler ─── */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev)  => ({ ...prev, [key]: '' }))
  }, [])

  /* ─── Validation ─── */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.sender_name.trim())
      newErrors.sender_name = 'Sender name is required'

    if (!formData.courier_company.trim())
      newErrors.courier_company = 'Courier company is required'

    if (!formData.received_date)
      newErrors.received_date = 'Received date is required'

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
        sender_name:     formData.sender_name.trim(),
        courier_company: formData.courier_company.trim(),
        tracking_number: formData.tracking_number.trim() || '',
        received_date:   formData.received_date,
        received_by:     formData.received_by  || null,
        delivered_to:    formData.delivered_to || null,
        status:          formData.status       || '',
        remarks:         formData.remarks.trim() || '',
        branchId:        String(branchId),
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-couriersregister', {
          ...basePayload,
          CreatedUser: String(userId),
        })
        showToast.success('Courier record added successfully')
      } else {
        if (!courierId) {
          showToast.error('Courier ID is missing')
          return
        }
        await axiosInstance.post(`/update-couriersregister/${courierId}`, {
          ...basePayload,
          ModifiedUser: String(userId),
        })
        showToast.success('Courier record updated successfully')
      }

      navigate('/frontoffice/courier-register-report')
    } catch (err) {
      console.error('Save courier failed:', err)
      showToast.error(err?.response?.data?.message || 'Failed to save courier record')
    } finally {
      setIsSaving(false)
    }
  }

  /* ─── Dropdown options ─── */

  const staffOptions = staffList.map((s) => ({
    value: s.employeeName,
    label: s.employeeName,
  }))

  const selectClass = (hasError) =>
    `w-full border rounded px-2 py-1.5 text-sm bg-white text-gray-800 focus:outline-none
     focus:ring-1 focus:ring-blue-500 ${hasError ? 'border-red-500' : 'border-gray-300'} disabled:opacity-50`

  const pageTitle =
    mode === 'add'  ? 'New Courier'  :
    mode === 'edit' ? 'Edit Courier' : 'View Courier'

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
  if (mode === 'view' && !canView) return <NoAccess message={message.view} />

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
                  onClick: () => navigate('/frontoffice/courier-register-report'),
                  variant: 'outline',
                },
              ]
            : [
                {
                  label: isSaving ? 'Saving...' : mode === 'edit' ? 'Update' : 'Save',
                  onClick:  handleSave,
                  disabled: isSaving || isLoading,
                  variant:  'primary',
                },
                {
                  label:   'Cancel',
                  onClick: () => navigate('/frontoffice/courier-register-report'),
                  variant: 'outline',
                },
              ]
        }
      />

      {/* ─── Form body ─── */}
      <div className="p-6 overflow-visible">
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

              {/* Sender Name */}
              <div className="grid grid-cols-[150px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Sender Name <span className="text-red-500">*</span></label>
                <div className="w-3/4">
                  <TextInput value={formData.sender_name} readOnly={isReadOnly} required error={errors.sender_name} onChange={(e) => handleChange('sender_name', e.target.value)} placeholder="Enter sender name" />
                </div>
              </div>

              {/* Courier Company */}
              <div className="grid grid-cols-[150px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Courier Company <span className="text-red-500">*</span></label>
                <div className="w-3/4">
                  <TextInput value={formData.courier_company} readOnly={isReadOnly} required error={errors.courier_company} onChange={(e) => handleChange('courier_company', e.target.value)} placeholder="e.g. FedEx, DHL" />
                </div>
              </div>

              {/* Tracking Number */}
              <div className="grid grid-cols-[150px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Tracking Number</label>
                <div className="w-3/4">
                  <TextInput value={formData.tracking_number} readOnly={isReadOnly} onChange={(e) => handleChange('tracking_number', e.target.value)} placeholder="Enter tracking number" />
                </div>
              </div>

              {/* Received Date */}
              <div className="grid grid-cols-[150px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Received Date <span className="text-red-500">*</span></label>
                <div className="w-1/2">
                  <TextInput type="date" value={formData.received_date} readOnly={isReadOnly} required error={errors.received_date} onChange={(e) => handleChange('received_date', e.target.value)} />
                </div>
              </div>

              {/* Received By */}
              <div className="grid grid-cols-[150px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Received By</label>
                <div className="w-3/4">
                  {isReadOnly ? (
                    <p className="text-sm text-gray-800 px-2 py-1.5">{formData.received_by || '-'}</p>
                  ) : (
                    <SearchableSelect value={formData.received_by} onChange={(val) => handleChange('received_by', val)} options={staffOptions} placeholder="-- Select Employee --" />
                  )}
                </div>
              </div>

              {/* Delivered To */}
              <div className="grid grid-cols-[150px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Delivered To</label>
                <div className="w-3/4">
                  {isReadOnly ? (
                    <p className="text-sm text-gray-800 px-2 py-1.5">{formData.delivered_to || '-'}</p>
                  ) : (
                    <SearchableSelect value={formData.delivered_to} onChange={(val) => handleChange('delivered_to', val)} options={staffOptions} placeholder="-- Select Employee --" />
                  )}
                </div>
              </div>

              {/* Status */}
              <div className="grid grid-cols-[150px_1fr] items-center gap-0">
                <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Status</label>
                <div className="w-1/2">
                  {isReadOnly ? (
                    <p className="text-sm text-gray-800 px-2 py-1.5">{formData.status || '-'}</p>
                  ) : (
                    <select value={formData.status} onChange={(e) => handleChange('status', e.target.value)} className={selectClass(false)}>
                      <option value="">-- Select Status --</option>
                      {STATUS_OPTIONS.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
                    </select>
                  )}
                </div>
              </div>

              {/* Remarks */}
              <div className="grid grid-cols-[150px_1fr] items-start gap-0">
                <label className="block font-medium text-gray-700 mt-1" style={{ fontSize: '13px' }}>Remarks</label>
                <div className="w-3/4">
                  <textarea name="remarks" value={formData.remarks} onChange={(e) => handleChange('remarks', e.target.value)} placeholder="Enter any remarks" disabled={isReadOnly} rows={3} className="w-full border rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white disabled:bg-gray-50 resize-none border-gray-300" />
                </div>
              </div>

            </div>{/* /flex */}
          </div>
        )}
      </div>
    </>
  )
}

export default CourierRegisterFormModal