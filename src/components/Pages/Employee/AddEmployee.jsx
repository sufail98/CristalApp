// src/components/pages/Master/Employee/AddEmployee.jsx
import React, { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import Navbar from '../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../utils/axiosConfig'
import { showToast } from '../../../utils/toast'
import { FaSave, FaTimes } from 'react-icons/fa'
import { apps } from '../../../utils/menuData'
import TextInput from '../../Common/LayOut/Textinput'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'
import { useDispatch, useSelector } from "react-redux";
// Constants


/* ================= HELPER FUNCTIONS ================= */

const resolvePhotoUrl = (photo) => {
  if (!photo) return null
  if (photo.startsWith('http://') || photo.startsWith('https://') || photo.startsWith('blob:')) {
    return photo
  }
  const base = axiosInstance.defaults.baseURL?.replace(/\/$/, '') || ''
  const cleanPhoto = photo.replace(/^\//, '')
  return `${base}/storage/${cleanPhoto}`
}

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

/* ================= STATIC OPTIONS ================= */

const genderOptions = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
]

const maritalStatusOptions = [
  { value: 'SINGLE', label: 'Single' },
  { value: 'MARRIED', label: 'Married' },
  { value: 'DIVORCED', label: 'Divorced' },
  { value: 'WIDOWED', label: 'Widowed' },
]

const bloodGroupOptions = [
  { value: 'A+', label: 'A+' },
  { value: 'A-', label: 'A-' },
  { value: 'B+', label: 'B+' },
  { value: 'B-', label: 'B-' },
  { value: 'AB+', label: 'AB+' },
  { value: 'AB-', label: 'AB-' },
  { value: 'O+', label: 'O+' },
  { value: 'O-', label: 'O-' },
]

const relationOptions = [
  { value: 'Father', label: 'Father' },
  { value: 'Mother', label: 'Mother' },
  { value: 'Spouse', label: 'Spouse' },
  { value: 'Sibling', label: 'Sibling' },
  { value: 'Other', label: 'Other' },
]

/* ================= INITIAL FORM STATE ================= */

const initialFormData = {
  employeeName: '',
  designationId: '',
  employeeCode: '',
  EmployeeCategoryId: '',
  mobileNo: '',
  active: true,
  address: '',
  gender: '',
  maritalStatus: '',
  Guardian: '',
  Relation: '',
  bloodGroup: '',
  phoneNo: '',
  email: '',
  dob: '',
  qualification: '',
  joiningDate: '',
  terminationDate: '',
  narration: '',
  voucherNo: '',
  suffixPrefixId: '',
  BankName: '',
  BranchName: '',
  AccountNo: '',
  IFSCCode: '',
  Remark: '',
  Iqamanumber: '',
  Iqamavalidity: '',
  Passwordno: '',
  Passwordvalidity: '',
  qualifications: [],
}

/* ================= COMPONENT ================= */

const AddEmployee = () => {
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  const { t } = useTranslation()

  const isEdit = !!id
  const employeeData = location.state?.employeeData


  const nameRef = useRef(null)
  const formCardRef = useRef(null)

  const masterApp = apps.find((app) => app.url === '/Master' || app.url === '/master')
  const menus = masterApp?.menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('employee')

  /* ================= STATE ================= */

  const [isSaving, setIsSaving] = useState(false)
  const [loadingEmployee, setLoadingEmployee] = useState(false)
  const [loadingDropdowns, setLoadingDropdowns] = useState(false)
  const pageLoading = loadingEmployee || loadingDropdowns

  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)

  const [errors, setErrors] = useState({})
  const [activeTab, setActiveTab] = useState('personal')

  const [designations, setDesignations] = useState([])
  const [employeeCategories, setEmployeeCategories] = useState([])

  const [formData, setFormData] = useState(initialFormData)

  const userId = useSelector((state) => state.auth.userData?.id);
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  /* ================= FETCH DROPDOWNS ================= */

  const fetchDropdowns = async () => {
    if (!branchId) return
    try {
      setLoadingDropdowns(true)
      const [desRes, catRes] = await Promise.all([
        
        axiosInstance.post('/designations', {
          branchId: branchId,
          userId: null,
        }),
        axiosInstance.post('/employeecategories', {
          branchId: branchId,
          userId: null,
        }),
      ])

      const desData = desRes?.data?.data || desRes?.data || []
      const catData = catRes?.data?.data || catRes?.data || []

      setDesignations(
        (Array.isArray(desData) ? desData : []).map((item) => ({
          value: String(item.designationId || item.DesignationId || item.id),
          label: item.designationName || item.Designation || item.name || 'Unknown',
        }))
      )

      setEmployeeCategories(
        (Array.isArray(catData) ? catData : []).map((item) => ({
          value: String(item.EmployeeCategoryId || item.id),
          label: item.EmployeeCategory || item.name || 'Unknown',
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

  /* ================= FETCH EMPLOYEE BY ID ================= */

  const fetchEmployeeById = async (empId) => {
    try {
      setLoadingEmployee(true)
      let data = null
      try {
        const res = await axiosInstance.get(`/get-employee/${empId}`)
        data = res?.data?.data || res?.data || null
      } catch (_) {
        const res = await axiosInstance.post('/employees', {
            branchId: branchId,
            userId: null,
          })

        const all = res?.data?.data || res?.data || []
        data = (Array.isArray(all) ? all : []).find(
          (e) => String(e.id || e.EmployeeId || e.employeeId) === String(empId)
        )
      }

      if (data) {
        populateForm(data)
      } else {
        showToast.error(t('menus.employees.toast.notFound') || 'Employee not found')
        navigate('/employees')
      }
    } catch (err) {
      console.error('Fetch employee error:', err?.response?.data || err)
      showToast.error(t('menus.employees.toast.fetchError') || 'Failed to load employee data')
    } finally {
      setLoadingEmployee(false)
    }
  }

  /* ================= POPULATE FORM ================= */

  const populateForm = (data) => {
    setFormData({
      employeeName: data.employeeName || '',
      designationId: String(data.designationId || ''),
      employeeCode: data.employeeCode || '',
      EmployeeCategoryId: String(data.EmployeeCategoryId || ''),
      mobileNo: data.mobileNo || '',
      active: data.active !== undefined ? data.active : true,
      address: data.address || '',
      gender: data.gender || '',
      maritalStatus: data.maritalStatus || '',
      Guardian: data.Guardian || '',
      Relation: data.Relation || '',
      bloodGroup: data.bloodGroup || '',
      phoneNo: data.phoneNo || '',
      email: data.email || '',
      dob: formatDateForInput(data.dob),
      qualification: data.qualification || '',
      joiningDate: formatDateForInput(data.joiningDate),
      terminationDate: formatDateForInput(data.terminationDate),
      narration: data.narration || '',
      voucherNo: data.voucherNo || '',
      suffixPrefixId: data.suffixPrefixId || '',
      BankName: data.BankName || '',
      BranchName: data.BranchName || '',
      AccountNo: data.AccountNo || '',
      IFSCCode: data.IFSCCode || '',
      Remark: data.Remark || '',
      Iqamanumber: data.Iqamanumber || '',
      Iqamavalidity: formatDateForInput(data.Iqamavalidity),
      Passwordno: data.Passwordno || '',
     Passwordvalidity: formatDateForInput(data.Passwordvalidity),
      qualifications: Array.isArray(data.qualifications) ? data.qualifications : [],
    })

    const photoField = data.empPhoto || data.photo || data.Photo || data.photoUrl || data.photo_url || null
    if (photoField) {
      setPhotoPreview(resolvePhotoUrl(photoField))
    } else {
      setPhotoPreview(null)
    }
  }

  /* ================= INIT ================= */

  useEffect(() => {
    if (!isEdit) return
    if (employeeData) {
      setLoadingEmployee(true)
      populateForm(employeeData)
      setLoadingEmployee(false)
    } else if (id) {
      fetchEmployeeById(id)
    }
  }, [isEdit, id, employeeData])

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

  const handleCancel = () => navigate('/employees')

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}

    if (!formData.employeeName?.trim()) {
      newErrors.employeeName = t('menus.employees.validation.nameRequired') || 'Employee Name is required'
    }

    if (!formData.designationId) {
      newErrors.designationId = t('menus.employees.validation.designationRequired') || 'Designation is required'
    }

    if (!formData.mobileNo?.trim()) {
      newErrors.mobileNo = t('menus.employees.validation.mobileRequired') || 'Mobile No is required'
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t('menus.employees.validation.emailInvalid') || 'Invalid email format'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || !validateForm()) return

    if (!userId) {
      showToast.error(t('common.errors.sessionExpired') || 'User session expired. Please login again.')
      return
    }
    if (!branchId) {
      showToast.error(t('common.errors.branchNotSelected') || 'Branch not selected. Please login again.')
      return
    }

    try {
      setIsSaving(true)

      // Build payload matching backend stored procedure parameter order
      const payload = {
        employeeName: formData.employeeName?.trim() || null,
        designationId: formData.designationId || null,
        dob: formData.dob || null,
        maritalStatus: formData.maritalStatus || null,
        gender: formData.gender || null,
        qualification: formData.qualification?.trim() || null,
        address: formData.address?.trim() || null,
        phoneNo: formData.phoneNo?.trim() || null,
        mobileNo: formData.mobileNo?.trim() || null,
        email: formData.email?.trim() || null,
        joiningDate: formData.joiningDate || null,
        terminationDate: formData.terminationDate || null,
         active: formData.active,
        narration: formData.narration?.trim() || null,
        bloodGroup: formData.bloodGroup || null,
        employeeCode: formData.employeeCode?.trim() || null,
        voucherNo: formData.voucherNo?.trim() || null,
        suffixPrefixId: formData.suffixPrefixId || null,
        EmployeeCategoryId: formData.EmployeeCategoryId || null,
        Guardian: formData.Guardian?.trim() || null,
        Relation: formData.Relation || null,
        Remark: formData.Remark?.trim() || null,
        BankName: formData.BankName?.trim() || null,
        BranchName: formData.BranchName?.trim() || null,
        AccountNo: formData.AccountNo?.trim() || null,
        IFSCCode: formData.IFSCCode?.trim() || null,
        branchId: branchId,
        Iqamanumber: formData.Iqamanumber?.trim() || null,
        Iqamavalidity: formData.Iqamavalidity || null,
      Passwordno: formData.Passwordno?.trim() || null,
Passwordvalidity: formData.Passwordvalidity || null,
         qualifications: formData.qualifications || [],
      }


      if (photo) {
        // Use FormData for file upload
        const formDataPayload = new FormData()

       Object.keys(payload).forEach((key) => { 
          const value = payload[key]
          if (key === 'qualifications') {
            formDataPayload.append(key, JSON.stringify(value))
          } else if (value === null) {
            formDataPayload.append(key, '')
          } else if (typeof value === 'boolean') {
            formDataPayload.append(key, value ? 'true' : 'false')
          } else {
            formDataPayload.append(key, value)
          }
        })

        formDataPayload.append('empPhoto', photo)

        if (isEdit) {
          formDataPayload.append('ModifiedUser', String(userId))
          await axiosInstance.post(`/update-employee/${id}`, formDataPayload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        } else {
          formDataPayload.append('CreatedUser', String(userId))
          await axiosInstance.post('/save-employee', formDataPayload, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        }
      } else {
        // No photo - send as JSON
        if (isEdit) {
          await axiosInstance.post(`/update-employee/${id}`, {
            ...payload,
            ModifiedUser: String(userId),
          })
        } else {
          await axiosInstance.post('/save-employee', {
            ...payload,
            CreatedUser: String(userId),
          })
        }
      }

      showToast.success(
        isEdit
          ? t('menus.employees.toast.updated') || 'Staff Updated Successfully'
          : t('menus.employees.toast.added') || 'Staff Added Successfully'
      )

      navigate('/employees')
    } catch (err) {
      console.error('Save Staff ERROR:', err?.response?.data || err)
      showToast.error(err?.response?.data?.message || t('menus.employees.toast.error') || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= KEYBOARD SHORTCUTS ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSave()
        return
      }

      if (e.key === 'Escape') {
        handleCancel()
        return
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [formData, isSaving])

  /* ================= TABS CONFIG ================= */

  const tabs = [
    { id: 'personal', label: t('menus.employees.tabs.personal') || 'Personal Details' },
    { id: 'documents', label: t('menus.employees.tabs.documents') || 'Documents' },
    { id: 'other', label: t('menus.employees.tabs.other') || 'Other Details' },
  ]

  /* ================= RENDER ================= */

   if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.employees') || 'Master'}
        subTitle={isEdit ? t('menus.employees.modal.edit') || 'Edit Staff' : t('menus.employees.modal.add') || 'Add Staff'}
        actionButtons={[
          {
            label: t('common.actions.cancel') || 'Cancel',
            onClick: handleCancel,
            className: 'bg-gray-500 hover:bg-gray-600',
            icon: <FaTimes size={12} />,
          },
          ...((isEdit ? canEdit : canAdd) ? [{
            label: isSaving
              ? t('common.saving') || 'Saving...'
              : isEdit
              ? t('common.actions.update') || 'Update'
              : t('common.actions.save') || 'Save',
            onClick: handleSave,
            disabled: isSaving,
            icon: <FaSave size={12} />,
          }] : []),
        ]}
      />

      {/* Main Card */}
      <div className="relative min-h-[80vh] overflow-auto">
        {pageLoading && (
          <div className="absolute inset-0 z-50 bg-white/70 backdrop-blur-sm flex justify-center items-center">
            <div className="text-sm text-gray-500">{t('common.loading') || 'Loading...'}</div>
          </div>
        )}

        <div className="mx-auto px-4 py-2">
          <div ref={formCardRef} className="max-w-6xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200">
            <div className="px-5 py-4">

              {/* Top Section */}
              <div className="mb-5">
                {/* Employee Name */}
                <div className="mb-4">
                  <label className="text-sm font-medium text-gray-500 mb-1 block">
                    {t('menus.employees.form.name') || 'Staff Name'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    ref={nameRef}
                    type="text"
                    value={formData.employeeName}
                    onChange={(e) => handleChange('employeeName', e.target.value)}
                    placeholder={t('menus.employees.form.namePlaceholder') || 'Type staff name'}
                    className={`w-full text-2xl font-bold bg-transparent border-0 border-b-2 
                      text-gray-900 placeholder:text-gray-400 
                      focus:outline-none pb-2 transition-colors
                      ${errors.employeeName ? 'border-red-500 focus:border-red-500' : 'border-gray-800 focus:border-blue-600'}`}
                  />
                  {errors.employeeName && (
                    <p className="text-xs text-red-500 mt-1">{errors.employeeName}</p>
                  )}
                </div>

                {/* Top Fields Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-3 p-4 bg-gray-50 rounded-lg border border-gray-100">
                  {/* Staff Code */}
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      {t('menus.employees.form.code') || 'Staff Code'}
                    </label>
                    <input
                      type="text"
                      value={formData.employeeCode}
                      onChange={(e) => handleChange('employeeCode', e.target.value)}
                      placeholder="Code"
                      className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-gray-900 text-sm"
                    />
                  </div>

                  {/* Designation */}
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      {t('menus.employees.form.designation') || 'Designation'} <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={formData.designationId}
                      onChange={(e) => handleChange('designationId', e.target.value)}
                      className={`w-full px-0 py-1.5 bg-transparent border-0 border-b text-sm focus:outline-none ${
                        errors.designationId ? 'border-red-500' : 'border-gray-300 focus:border-gray-900'
                      }`}
                    >
                      <option value="">{t('common.select') || 'Select'}</option>
                      {designations.map((d) => (
                        <option key={d.value} value={d.value}>{d.label}</option>
                      ))}
                    </select>
                    {errors.designationId && (
                      <p className="text-xs text-red-500 mt-0.5">{errors.designationId}</p>
                    )}
                  </div>

                  {/* Category */}
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      {t('menus.employees.form.category') || 'Category'}
                    </label>
                    <select
                      value={formData.EmployeeCategoryId}
                      onChange={(e) => handleChange('EmployeeCategoryId', e.target.value)}
                      className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                    >
                      <option value="">{t('common.select') || 'Select'}</option>
                      {employeeCategories.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Mobile No */}
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block uppercase tracking-wide">
                      {t('menus.employees.form.mobile') || 'Mobile No'} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.mobileNo}
                      onChange={(e) => handleChange('mobileNo', e.target.value)}
                      placeholder="10-digit mobile"
                      className={`w-full px-0 py-1.5 bg-transparent border-0 border-b text-sm focus:outline-none ${
                        errors.mobileNo ? 'border-red-500' : 'border-gray-300 focus:border-gray-900'
                      }`}
                    />
                    {errors.mobileNo && (
                      <p className="text-xs text-red-500 mt-0.5">{errors.mobileNo}</p>
                    )}
                  </div>

                  {/* Photo Upload */}
                  <div className="flex items-center gap-6 col-span-1">
                    <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-gray-300 bg-white shadow-sm group flex-shrink-0">
                      {photoPreview ? (
                        <img src={photoPreview} alt="Employee" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center w-full h-full gap-1">
                          <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
                          </svg>
                          <span className="text-[9px] text-gray-400 uppercase tracking-widest font-medium">Photo</span>
                        </div>
                      )}

                      <label className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-1 cursor-pointer transition-opacity duration-200">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125" />
                        </svg>
                        <span className="text-white text-[10px] font-medium tracking-wide">Edit</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files[0]
                            if (file) {
                              setPhoto(file)
                              setPhotoPreview(URL.createObjectURL(file))
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="border-t border-gray-200 pt-3">
                <div className="flex border-b border-gray-300 overflow-x-auto">
                  {tabs.map((tab, index) => (
                    <div key={tab.id} className="flex items-center flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveTab(activeTab === tab.id ? null : tab.id)}
                        className={`px-5 py-2.5 text-sm font-medium transition-all whitespace-nowrap
                          ${activeTab === tab.id
                            ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                            : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                      >
                        {tab.label}
                      </button>
                      {index < tabs.length - 1 && <div className="h-6 w-px bg-gray-300" />}
                    </div>
                  ))}
                </div>

                {activeTab && (
                  <div className="border border-gray-200 border-t-0 rounded-b-lg p-5 bg-gray-50 min-h-[280px]">

                    {/* ═══ PERSONAL DETAILS TAB ═══ */}
                    {activeTab === 'personal' && (
                      <div className="space-y-4">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
                          {t('menus.employees.tabs.personal') || 'Personal Details'}
                        </h3>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
                          {/* Left Column */}
                          <div className="space-y-4">
                            <FormField label={t('menus.employees.form.address') || 'Address'}>
                              <textarea
                                value={formData.address}
                                onChange={(e) => handleChange('address', e.target.value)}
                                placeholder={t('menus.employees.form.addressPlaceholder') || 'Type full address'}
                                rows={3}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900 resize-none"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.gender') || 'Gender'}>
                              <select
                                value={formData.gender}
                                onChange={(e) => handleChange('gender', e.target.value)}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              >
                                <option value="">{t('common.select') || 'Select'}</option>
                                {genderOptions.map((g) => (
                                  <option key={g.value} value={g.value}>{g.label}</option>
                                ))}
                              </select>
                            </FormField>
                            <FormField label={t('menus.employees.form.maritalStatus') || 'Marital Status'}>
                              <select
                                value={formData.maritalStatus}
                                onChange={(e) => handleChange('maritalStatus', e.target.value)}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              >
                                <option value="">{t('common.select') || 'Select'}</option>
                                {maritalStatusOptions.map((m) => (
                                  <option key={m.value} value={m.value}>{m.label}</option>
                                ))}
                              </select>
                            </FormField>
                            <FormField label={t('menus.employees.form.guardian') || 'Guardian'}>
                              <input
                                type="text"
                                value={formData.Guardian}
                                onChange={(e) => handleChange('Guardian', e.target.value)}
                                placeholder={t('menus.employees.form.guardianPlaceholder') || 'Type guardian name'}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.relation') || 'Relation'}>
                              <select
                                value={formData.Relation}
                                onChange={(e) => handleChange('Relation', e.target.value)}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              >
                                <option value="">{t('common.select') || 'Select'}</option>
                                {relationOptions.map((r) => (
                                  <option key={r.value} value={r.value}>{r.label}</option>
                                ))}
                              </select>
                            </FormField>
                          </div>

                          {/* Right Column */}
                          <div className="space-y-4">
                            <FormField label={t('menus.employees.form.bloodGroup') || 'Blood Group'}>
                              <select
                                value={formData.bloodGroup}
                                onChange={(e) => handleChange('bloodGroup', e.target.value)}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              >
                                <option value="">{t('common.select') || 'Select'}</option>
                                {bloodGroupOptions.map((b) => (
                                  <option key={b.value} value={b.value}>{b.label}</option>
                                ))}
                              </select>
                            </FormField>
                            <FormField label={t('menus.employees.form.phone') || 'Phone No'}>
                              <input
                                type="text"
                                value={formData.phoneNo}
                                onChange={(e) => handleChange('phoneNo', e.target.value)}
                                placeholder={t('menus.employees.form.phonePlaceholder') || 'Type phone number'}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.email') || 'Email'} error={errors.email}>
                              <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => handleChange('email', e.target.value)}
                                placeholder={t('menus.employees.form.emailPlaceholder') || 'Type email address'}
                                className={`w-full px-0 py-1.5 bg-transparent border-0 border-b text-sm focus:outline-none ${
                                  errors.email ? 'border-red-500' : 'border-gray-300 focus:border-gray-900'
                                }`}
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.dob') || 'Date of Birth'}>
  <TextInput type="date" value={formData.dob} onChange={(e) => handleChange('dob', e.target.value)} size="sm" />
</FormField>
                            <FormField label={t('menus.employees.form.qualification') || 'Qualification'}>
                              <input
                                type="text"
                                value={formData.qualification}
                                onChange={(e) => handleChange('qualification', e.target.value)}
                                placeholder={t('menus.employees.form.qualificationPlaceholder') || 'Type qualification'}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ═══ DOCUMENTS TAB ═══ */}
                    {activeTab === 'documents' && (
                      <div className="space-y-6">
                        {/* Iqama Details */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
                            {t('menus.employees.section.iqamaDetails') || 'Iqama Details'}
                          </h3>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
                            <FormField label={t('menus.employees.form.iqamaNumber') || 'Iqama Number'}>
                              <input
                                type="text"
                                value={formData.Iqamanumber}
                                onChange={(e) => handleChange('Iqamanumber', e.target.value)}
                                placeholder="Enter Iqama number"
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.iqamaValidity') || 'Iqama Validity'}>
  <TextInput type="date" value={formData.Iqamavalidity} onChange={(e) => handleChange('Iqamavalidity', e.target.value)} size="sm" />
</FormField>
                          </div>
                        </div>

                        {/* Passport Details */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
                            {t('menus.employees.section.passportDetails') || 'Passport Details'}
                          </h3>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
                            <FormField label={t('menus.employees.form.passportNo') || 'Passport Number'}>
                              <input
                                type="text"
                                value={formData.Passwordno}
                                onChange={(e) => handleChange('Passwordno', e.target.value)}
                                placeholder="Enter passport number"
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.passportValidity') || 'Passport Validity'}>
  <TextInput type="date" value={formData.Passwordvalidity} onChange={(e) => handleChange('Passwordvalidity', e.target.value)} size="sm" />
</FormField>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ═══ OTHER DETAILS TAB ═══ */}
                    {activeTab === 'other' && (
                      <div className="space-y-6">
                        {/* Staff Details */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
                            {t('menus.employees.section.staffDetails') || 'Staff Details'}
                          </h3>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
                            <FormField label={t('menus.employees.form.joiningDate') || 'Joining Date'}>
  <TextInput type="date" value={formData.joiningDate} onChange={(e) => handleChange('joiningDate', e.target.value)} size="sm" />
</FormField>
                            <FormField label={t('menus.employees.form.terminationDate') || 'Termination Date'}>
  <TextInput type="date" value={formData.terminationDate} onChange={(e) => handleChange('terminationDate', e.target.value)} size="sm" />
</FormField>
                            <FormField label={t('menus.employees.form.narration') || 'Narration'}>
                              <textarea
                                value={formData.narration}
                                onChange={(e) => handleChange('narration', e.target.value)}
                                placeholder={t('menus.employees.form.narrationPlaceholder') || 'Type narration'}
                                rows={3}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900 resize-none"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.remark') || 'Remark'}>
                              <textarea
                                value={formData.Remark}
                                onChange={(e) => handleChange('Remark', e.target.value)}
                                placeholder={t('menus.employees.form.remarkPlaceholder') || 'Type remark'}
                                rows={2}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900 resize-none"
                              />
                            </FormField>
                          </div>
                        </div>

                        {/* Bank Details */}
                        <div>
                          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-4">
                            {t('menus.employees.section.bankDetails') || 'Bank Details'}
                          </h3>
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
                            <FormField label={t('menus.employees.form.bankName') || 'Bank Name'}>
                              <input
                                type="text"
                                value={formData.BankName}
                                onChange={(e) => handleChange('BankName', e.target.value)}
                                placeholder={t('menus.employees.form.bankNamePlaceholder') || 'Type bank name'}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.branchName') || 'Branch Name'}>
                              <input
                                type="text"
                                value={formData.BranchName}
                                onChange={(e) => handleChange('BranchName', e.target.value)}
                                placeholder={t('menus.employees.form.branchNamePlaceholder') || 'Type branch name'}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.accountNo') || 'Account No'}>
                              <input
                                type="text"
                                value={formData.AccountNo}
                                onChange={(e) => handleChange('AccountNo', e.target.value)}
                                placeholder={t('menus.employees.form.accountNoPlaceholder') || 'Type account number'}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                            <FormField label={t('menus.employees.form.ifscCode') || 'IFSC Code'}>
                              <input
                                type="text"
                                value={formData.IFSCCode}
                                onChange={(e) => handleChange('IFSCCode', e.target.value)}
                                placeholder={t('menus.employees.form.ifscCodePlaceholder') || 'Type IFSC code'}
                                className="w-full px-0 py-1.5 bg-transparent border-0 border-b border-gray-300 text-sm focus:outline-none focus:border-gray-900"
                              />
                            </FormField>
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  )
}

/* ================= FORM FIELD COMPONENT ================= */

const FormField = ({ label, required, children, error }) => (
  <div className="grid grid-cols-[140px_1fr] items-start gap-3">
    <label className="text-sm font-medium text-gray-700 pt-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div>
      {children}
      {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
    </div>
  </div>
)

export default AddEmployee