import React, { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FaSave, FaTimes, FaTrash, FaPlus } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import TextInput from '../../../Common/LayOut/Textinput'
import Dropdown from '../../../Common/LayOut/Dropdown'
import TextArea from '../../../Common/LayOut/Textarea'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useDispatch, useSelector } from 'react-redux'
import Navbar from '../../../Common/Navbar'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Loading from '../../../Common/Loading'

/* ================= HELPER FUNCTIONS ================= */

const formatDateForInput = (dateValue) => {
  if (!dateValue) return ''
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) return dateValue
  if (typeof dateValue === 'string' && dateValue.includes('T')) return dateValue.split('T')[0]
  if (typeof dateValue === 'string' && dateValue.includes(' ')) return dateValue.split(' ')[0]
  try {
    const date = new Date(dateValue)
    if (!isNaN(date.getTime())) return date.toISOString().split('T')[0]
  } catch (_) {}
  return ''
}

/* ================= CONSTANTS ================= */

const attendanceStatusOptions = [
  { value: 'Present', label: 'Present' },
  { value: 'Absent', label: 'Absent' },
  { value: 'Leave', label: 'Leave' },
  { value: 'HalfDay', label: 'Half Day' },
  { value: 'OnDuty', label: 'On Duty' },
]

const initialFormData = {
  date: '',
  narration: '',
  details: [],
}

const initialDetailRow = {
  employeeId: '',
  status: 'Present',
  OTMnt: 0,
}

/* ================= COMPONENT ================= */

const StaffAttendanceForm = () => {
  const navigate = useNavigate()
  const { attendanceMasterId } = useParams()
  const location = useLocation()
  const { t } = useTranslation()

  const isEdit = !!attendanceMasterId
  const attendanceData = location.state?.attendanceData

  const nameRef = useRef(null)
  const formCardRef = useRef(null)

  const masterApp = apps.find((app) => app.url === '/Payroll' || app.url === '/payroll')
  const menus = masterApp?.menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } =
    usePermission('staffattendance')

  /* ================= STATE ================= */

  const [isSaving, setIsSaving] = useState(false)
  const [loadingData, setLoadingData] = useState(false)
  const [loadingDropdowns, setLoadingDropdowns] = useState(false)
  const pageLoading = loadingData || loadingDropdowns

  const [errors, setErrors] = useState({})

  const [employees, setEmployees] = useState([])
  const [formData, setFormData] = useState(initialFormData)

  const userId = useSelector((state) => state.auth.userData?.id)
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1)

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
    if (!branchId) return
    try {
      setLoadingDropdowns(true)
      const empRes = await axiosInstance.post('/employees', {
        branchId: branchId,
        userId: null,
      })

      const empData = empRes?.data?.data || empRes?.data || []

      setEmployees(
        (Array.isArray(empData) ? empData : []).map((item) => ({
          value: String(item.employeeId || item.id),
          label: item.employeeName || item.name || 'Unknown',
        }))
      )
    } catch (err) {
      console.error('Dropdown fetch error:', err?.response?.data || err)
    } finally {
      setLoadingDropdowns(false)
    }
  }

  useEffect(() => {
    if (branchId) fetchDropdowns()
  }, [branchId])

  /* ================= FETCH ATTENDANCE BY ID ================= */

  const fetchAttendanceById = async (attendanceId) => {
  try {
    setLoadingData(true)
    const res = await axiosInstance.get(`/staffattendencemaster-byId/${attendanceId}`)
    console.log(res.data);
    
    const responseData = res?.data || null

    if (responseData) {
      populateForm(responseData)
    } else {
      showToast.error(t('notFound') || 'Attendance record not found')
    //   navigate('/payroll/registration/staff-attentance/list')
    }
  } catch (err) {
    console.error('Fetch attendance error:', err?.response?.data || err)
    showToast.error(t('fetchError') || 'Failed to load attendance data')
  } finally {
    setLoadingData(false)
  }
}

  /* ================= POPULATE FORM ================= */

 const populateForm = (responseData) => {
  const master = responseData.master || {}
  const details = Array.isArray(responseData.details) ? responseData.details : []

  setFormData({
    date: formatDateForInput(master.date),
    narration: master.narration || '',
    details: details.map((detail) => ({
      employeeId: String(detail.employeeId || ''),
      status: detail.status || 'Present',
      OTMnt: detail.OTMnt || 0,
    })),
  })
}

  /* ================= INIT ================= */

useEffect(() => {
  if (!isEdit) return
  fetchAttendanceById(attendanceMasterId)
}, [isEdit, attendanceMasterId])

  /* ================= AUTO FOCUS ================= */

  useEffect(() => {
    if (!pageLoading) {
      const timer = setTimeout(() => {
        nameRef.current?.focus()
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [pageLoading])

  /* ================= HANDLERS ================= */

  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const handleDetailChange = (index, key, value) => {
    setFormData((prev) => {
      const newDetails = [...prev.details]
      newDetails[index] = { ...newDetails[index], [key]: value }
      return { ...prev, details: newDetails }
    })
  }

  const handleAddDetail = () => {
    setFormData((prev) => ({
      ...prev,
      details: [...prev.details, { ...initialDetailRow }],
    }))
  }

  const handleRemoveDetail = (index) => {
    setFormData((prev) => ({
      ...prev,
      details: prev.details.filter((_, i) => i !== index),
    }))
  }

  const handleCancel = () => navigate('/payroll/registration/staff-attentance/list')

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}

    if (!formData.date?.trim()) {
      newErrors.date = t('dateRequired') || 'Date is required'
    }

    if (formData.details.length === 0) {
      newErrors.details = t('detailsRequired') || 'At least one employee attendance is required'
    } else {
      formData.details.forEach((detail, index) => {
        if (!detail.employeeId) {
          newErrors[`employee_${index}`] = t('employeeRequired') || 'Employee is required'
        }
      })
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || !validateForm()) return

    if (!userId) {
      showToast.error(t('sessionExpired') || 'User session expired. Please login again.')
      return
    }
    if (!branchId) {
      showToast.error(t('branchNotSelected') || 'Branch not selected. Please login again.')
      return
    }

    try {
      setIsSaving(true)

      const payload = {
        date: formData.date,
        narration: formData.narration?.trim() || '',
        branchId: branchId,
        details: formData.details.map((detail) => ({
          employeeId: parseInt(detail.employeeId),
          status: detail.status || 'Present',
          OTMnt: parseInt(detail.OTMnt) || 0,
        })),
      }

      if (isEdit) {
        payload.CreatedUser = 'admin'
        await axiosInstance.post(`/update-staffattendencemaster/${attendanceMasterId}`, payload)
      } else {
        payload.CreatedUser = String(userId)
        await axiosInstance.post('/save-staffattendencemaster', payload)
      }

      showToast.success(
        isEdit
          ? t('staffattendance.toast.updated') || 'Attendance Updated Successfully'
          : t('staffattendance.toast.added') || 'Attendance Added Successfully'
      )

      navigate('/payroll/registration/staff-attentance/list')
    } catch (err) {
      console.error('Save Attendance ERROR:', err?.response?.data || err)
      showToast.error(err?.response?.data?.message || t('staffattendance.toast.error') || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= KEYBOARD SHORTCUTS ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        handleSave()
      }
      if (e.key === 'Escape') {
        handleCancel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [formData, isSaving])

  /* ================= PERMISSION CHECK ================= */

  if (permFetched && !canView) {
    return <NoAccess message={message} />
  }

  if (permFetched && isEdit && !canEdit) {
    return <NoAccess message={message} />
  }

  if (permFetched && !isEdit && !canAdd) {
    return <NoAccess message={message} />
  }

  /* ================= JSX ================= */

  return (
    <>
      <Navbar
        pageTitle={t('apps.payroll') || 'Payroll'}
        subTitle={isEdit ? t('staffattendance.editTitle') || 'Edit Staff Attendance' : t('staffattendance.addTitle') || 'Add Staff Attendance'}
        actionButtons={[
          {
            label: t('common.actions.cancel') || 'Cancel',
            onClick: handleCancel,
            className: 'bg-gray-500 hover:bg-gray-600',
            icon: <FaTimes size={12} />,
          },
          ...((isEdit ? canEdit : canAdd) ? [{
            label: isSaving
              ? t('common.actions.saving') || 'Saving...'
              : isEdit
              ? t('common.actions.update') || 'Update'
              : t('common.actions.save') || 'Save',
            onClick: handleSave,
            disabled: isSaving,
            icon: <FaSave size={12} />,
          }] : []),
        ]}
      />
      <div className="p-6 bg-gray-50 min-h-screen overflow-y-auto" style={{ maxHeight: 'calc(100vh - 64px)' }}>
        <div className="max-w-6xl mx-auto">

          {/* ================= LOADING ================= */}
          {pageLoading && (
           <Loading/>
          )}

          {!pageLoading && (
            <div ref={formCardRef} className="bg-white rounded-lg shadow-md p-6">
              {/* ================= MAIN FORM ================= */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {/* Date */}
                <div>
                  <TextInput
                    ref={nameRef}
                    label={t('staffattendance.date') || 'Date'}
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleChange('date', e.target.value)}
                    error={errors.date}
                    required
                  />
                </div>

               
              </div>

              {/* Narration */}
              <div className="mb-8">
                <TextArea
                  label={t('staffattendance.narration') || 'Narration'}
                  value={formData.narration}
                  onChange={(e) => handleChange('narration', e.target.value)}
                  placeholder="Enter remarks or notes"
                  rows={3}
                />
              </div>

              {/* ================= EMPLOYEE ATTENDANCE DETAILS ================= */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-700">
                    {t('staffattendance.employeeDetails') || 'Employee Attendance Details'}
                  </h2>
                  <button
                    onClick={handleAddDetail}
                    className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
                  >
                    <FaPlus size={16} />
                    {t('staffattendance.addEmployee') || 'Add Employee'}
                  </button>
                </div>

                {errors.details && <p className="text-red-500 text-sm mb-4">{errors.details}</p>}

                {formData.details.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">{t('staffattendance.noEmployees') || 'No employees added yet. Click "Add Employee" to start.'}</p>
                ) : (
                  <div className=" border rounded-lg">
                    <table className="w-full">
                      <thead className="bg-gray-100 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">{t('staffattendance.slNo') || 'S.L No'}</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">{t('staffattendance.employee') || 'Employee'}</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">{t('staffattendance.status') || 'Status'}</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">{t('staffattendance.otMnt') || 'OT Minutes'}</th>
                          <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">{t('staffattendance.action') || 'Action'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {formData.details.map((detail, index) => (
                          <tr key={index} className="border-b hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 text-sm text-gray-700">{index + 1}</td>
                            <td className="px-4 py-3">
                              <Dropdown
                                options={employees}
                                value={detail.employeeId}
                                onChange={(value) => handleDetailChange(index, 'employeeId', value)}
                                placeholder="Select Employee"
                                searchable
                                error={errors[`employee_${index}`]}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <Dropdown
                                options={attendanceStatusOptions}
                                value={detail.status}
                                onChange={(value) => handleDetailChange(index, 'status', value)}
                                placeholder="Select Status"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <TextInput
                                type="number"
                                value={detail.OTMnt}
                                onChange={(e) => handleDetailChange(index, 'OTMnt', e.target.value)}
                                placeholder="0"
                                min="0"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                onClick={() => handleRemoveDetail(index)}
                                className="inline-flex items-center justify-center p-2 text-red-500 hover:bg-red-50 rounded transition-colors"
                                title="Delete row"
                              >
                                <FaTrash size={16} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

             
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default StaffAttendanceForm
