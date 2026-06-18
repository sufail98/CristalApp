// src/components/Pages/FrontOffice/AdmissionEnquiryForm.jsx
import React, { useState, useEffect, useRef } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import Navbar from '../../../Common/Navbar'
import Textinput from '../../../Common/LayOut/Textinput'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { useSelector } from 'react-redux'
import { apps } from '../../../../utils/menuData'
import { FaSave, FaTimes } from 'react-icons/fa'


const BRANCH_ID = 1

const initialFormData = {
  AccYear: '',
  RegistrationNo: '',
  Edate: '',
  Name: '',
  FatherName: '',
  PlaceId: '',
  PhoneNo: '',
  MobileNo: '',
  StandardId: '',
  DOB: '',
  Lastdate: '',
  Tentativedate: '',
  JoinedStatus: false,
}

const AdmissionEnquiryForm = () => {
  const params = useParams()
const enquiryId = params.enquiryId || params.id
console.log('PARAMS:', params, '| enquiryId:', enquiryId)
  const navigate      = useNavigate()
  const location      = useLocation()
  const { t }         = useTranslation()
  const firstFieldRef = useRef(null)
  const [isGeneratingRegNo, setIsGeneratingRegNo] = useState(false)

  const { menus = [], enquiryData } = location.state || {}

  /* ── Redux selectors ── */
  const userId = useSelector(
    (state) => state.auth?.userData?.id || ''
  )
  console.log(userId,'gggg');
  
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  // Academic year list from persisted Redux (persist:accYear)
  const accYearsList      = useSelector((state) => state.accYear?.accYears || [])
  const selectedAccYearId = useSelector((state) => state.accYear?.selectedAccYear)
  const { standards: reduxStandards } = useSelector((state) => state.stdDiv)
const standardList = Array.isArray(reduxStandards)
  ? reduxStandards
  : Array.isArray(reduxStandards?.Standard)
  ? reduxStandards.Standard
  : []

  const activeAccYear = (() => {
    if (!accYearsList.length) return ''
    const match = accYearsList.find(
      (y) => String(y.AccYearId) === String(selectedAccYearId)
    )
    return (match || accYearsList[0])?.AccYear || ''
  })()

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const appMenus = frontOfficeApp?.menus || menus || []

  const {
  canAdd, canEdit, canView,
  message, loading: permLoading, fetched: permFetched
} = usePermission('admissionEnquiry')

  const isEditMode = Boolean(enquiryId)
  const pageTitle  = isEditMode ? 'Edit Admission Enquiry' : 'Add Admission Enquiry'

  const [formData,     setFormData]     = useState(initialFormData)
  const [loading,      setLoading]      = useState(false)
  const [isSaving,     setIsSaving]     = useState(false)
  const [errors,       setErrors]       = useState({})
  // ✅ Exact field names confirmed from PlaceList.jsx and Standard.jsx
  const [placeList,    setPlaceList]    = useState([])   // { PlaceId, Place }
  // const [standardList, setStandardList] = useState([])   // { StandardId, Standard }

  /* ================= HELPERS ================= */

  const formatDate = (dateString) => {
    if (!dateString) return ''
    try { return new Date(dateString).toISOString().slice(0, 10) }
    catch { return '' }
  }

  const mapToForm = (data) => ({
    AccYear:        data.AccYear        ?? activeAccYear,
    RegistrationNo: data.RegistrationNo ?? '',
    Edate:          formatDate(data.Edate),
    Name:           data.Name           ?? '',
    FatherName:     data.FatherName     ?? '',
    PlaceId:        data.PlaceId   != null ? String(data.PlaceId)    : '',
    PhoneNo:        data.PhoneNo        ?? '',
    MobileNo:       data.MobileNo       ?? '',
    StandardId:     data.StandardId != null ? String(data.StandardId) : '',
    DOB:            formatDate(data.DOB),
    Lastdate:       formatDate(data.Lastdate),
    Tentativedate:  formatDate(data.Tentativedate),
    JoinedStatus:   data.JoinedStatus === true || data.JoinedStatus === 1,
  })

  /* ✅ Auto-fill AccYear on Add mode */
 /* ✅ Auto-fill AccYear from Redux on Add mode */
useEffect(() => {
  if (!isEditMode && activeAccYear) {
    setFormData((prev) => ({ ...prev, AccYear: activeAccYear }))
  }
}, [activeAccYear, isEditMode])

/* ✅ Generate RegNo whenever AccYear is set in Add mode */
useEffect(() => {
  if (!isEditMode && formData.AccYear) {
    generateRegistrationNo(formData.AccYear)
  }
}, [formData.AccYear, isEditMode])

  /* ================= FETCH (EDIT) ================= */

  useEffect(() => {
    if (isEditMode && enquiryId) {
      fetchEnquiryData()
    } else if (enquiryData) {
      setFormData(mapToForm(enquiryData))
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [enquiryId, isEditMode])

  const fetchEnquiryData = async () => {
    try {
      setLoading(true)
      const res  = await axiosInstance.get(`/admissionenquiry-byid/${enquiryId}`)
      const data = res?.data?.data || res?.data
      if (data) setFormData(mapToForm(data))
    } catch (err) {
      console.error('Fetch Enquiry ERROR:', err)
      showToast.error('Failed to load enquiry data')
      navigate('/frontoffice/admission-enquiry')
    } finally {
      setLoading(false)
    }
  }

  const generateRegistrationNo = async (accYear) => {
  if (!accYear) return
  try {
    setIsGeneratingRegNo(true)
    const res = await axiosInstance.post('/admissionenquiry-registerno-generation', {
      AccYear: accYear,
    })
    console.log('📥 FULL API RESPONSE:', res)

   const regNo =
  res?.registration_no ||        // ✅ res IS the data already
  res?.RegistrationNo ||
  ''

console.log('✅ regNo extracted:', regNo)


    if (regNo) {
      setFormData((prev) => ({ ...prev, RegistrationNo: regNo }))
    }
  } catch (err) {
    console.error('RegNo generation failed:', err)
    showToast.error('Failed to generate Registration No')
  } finally {
    setIsGeneratingRegNo(false)
  }
}

  /* ================= FETCH DROPDOWNS ================= */
  // ✅ Endpoints and field names taken directly from PlaceList.jsx & Standard.jsx

 useEffect(() => {
  const fetchDropdowns = async () => {
    try {
      const [placesRes] = await Promise.allSettled([
        axiosInstance.post(`/places`, {
          branchId: selectedBranchId,
          userId: null,
        }),
      ])

      if (placesRes.status === 'fulfilled') {
        setPlaceList(placesRes.value?.data || [])
      } else {
        console.warn('Places API failed:', placesRes.reason)
      }
      // standardList comes from Redux — no API call needed
    } catch (err) {
      console.error('Dropdown fetch error:', err)
    }
  }
  fetchDropdowns()
}, [selectedBranchId, userId])

  /* ================= KEYBOARD SHORTCUT — Ctrl+S ================= */

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    document.addEventListener('keydown', handler, true)
    return () => document.removeEventListener('keydown', handler, true)
  }, [formData])

  /* ================= FORM HANDLERS ================= */

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}
    const req = 'Required'
    if (!formData.AccYear?.trim())  newErrors.AccYear    = req
    if (!formData.Name?.trim())     newErrors.Name       = req
    if (!formData.PhoneNo?.trim())  newErrors.PhoneNo    = req
    if (!formData.Edate)            newErrors.Edate      = req
    if (!formData.StandardId)       newErrors.StandardId = req
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

 /* ================= SAVE ================= */

const handleSave = async () => {
  if (isSaving) return

  // ✅ Guard: userId must exist before saving
  if (!userId) {
    showToast.error('User session not found. Please re-login.')
    return
  }

  if (!validateForm()) {
    showToast.error('Please fill all required fields')
    return
  }

  const payload = {
    AccYear: formData.AccYear,
    RegistrationNo: formData.RegistrationNo,
    Edate: formData.Edate ? new Date(formData.Edate).toISOString() : '',
    Name: formData.Name,
    FatherName: formData.FatherName,
    PlaceId: formData.PlaceId || null,
    PhoneNo: formData.PhoneNo,
    MobileNo: formData.MobileNo,
    StandardId: formData.StandardId || null,
    DOB: formData.DOB ? new Date(formData.DOB).toISOString() : null,
    Lastdate: formData.Lastdate ? new Date(formData.Lastdate).toISOString() : null,
    Tentativedate: formData.Tentativedate ? new Date(formData.Tentativedate).toISOString() : null,
    JoinedStatus: formData.JoinedStatus,
    branchId: selectedBranchId,
    ...(isEditMode && { EnquiryId: enquiryId }),
    ...(isEditMode
      ? { ModifiedUser: String(userId) }
      : { CreatedUser: String(userId) }),
  }

  try {
    setIsSaving(true)
    if (isEditMode) {
      await axiosInstance.post(`/update-admissionenquiry/${enquiryId}`, payload)
      showToast.success('Admission enquiry updated successfully')
    } else {
      await axiosInstance.post('/save-admissionenquiry', payload)
      showToast.success('Admission enquiry added successfully')
    }
    navigate('/frontoffice/admission-enquiry', { state: { menus: appMenus } })
  } catch (err) {
    console.error('Save failed:', err)
    showToast.error(err?.response?.data?.message || 'Save failed')
  } finally {
    setIsSaving(false)
  }
}

  /* ================= SELECT STYLE ================= */

 const selectClass = (fieldName) =>
  `w-full border rounded px-2 py-1.5 text-sm bg-white
   text-gray-800
   focus:outline-none focus:ring-1 focus:ring-blue-500
   disabled:bg-gray-100 disabled:text-black
   ${errors[fieldName] ? 'border-red-500' : 'border-black-300'}`

      if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!isEditMode && !canAdd)  return <NoAccess message={message.add} />
if (isEditMode  && !canEdit) return <NoAccess message={message.edit} />

  /* ================= RENDER ================= */

  return (
    <div className="flex flex-col h-screen overflow-hidden">
     <Navbar
  menus={appMenus}
  pageTitle="Front Office"
  subTitle={pageTitle}
  actionButtons={[
    {
      label: 'Close',
      onClick: () =>
        navigate('/frontoffice/admission-enquiry', {
          state: { menus: appMenus },
        }),
      icon: <FaTimes size={14} />,
      disabled: isSaving,
    },
    {
      label: isSaving
        ? isEditMode
          ? 'Updating...'
          : 'Saving...'
        : isEditMode
        ? 'Update'
        : 'Save',
      onClick: handleSave,
      icon: <FaSave size={14} />,
      disabled: isSaving || loading,
    },
  ]}
/>

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">



          {loading ? (
            <div className="flex-1 flex justify-center items-center">
              <span className="text-sm text-gray-500">Loading...</span>
            </div>
          ) : (
            <>
              {/* Form Body */}
              <div className="flex-1 overflow-auto px-5 py-4">
                <div className="flex flex-col space-y-3 justify-center max-w-2xl mx-auto">

                  {/* Academic Year */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Acc Year <span className="text-red-500">*</span></label>
                    <div className="w-1/2">
                      <select name="AccYear" value={formData.AccYear} onChange={handleChange} disabled={loading} className={selectClass('AccYear', formData.AccYear)}>
                        <option value="">-- Select Year --</option>
                        {accYearsList.map((y) => (
                          <option key={y.AccYearId} value={y.AccYear}>{y.AccYear}</option>
                        ))}
                      </select>
                      {errors.AccYear && <p className="text-xs text-red-500 mt-0.5">{errors.AccYear}</p>}
                    </div>
                  </div>

                  {/* Registration No */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Registration No</label>
                    <div className="w-1/2 flex items-center gap-1">
                      <Textinput ref={firstFieldRef} name="RegistrationNo" value={isGeneratingRegNo ? 'Generating...' : formData.RegistrationNo} onChange={handleChange} placeholder="Auto-generated" disabled={true} className="flex-1" />
                      {!isEditMode && (
                        <button type="button" title="Re-generate Registration No" onClick={() => generateRegistrationNo(formData.AccYear)} disabled={isGeneratingRegNo || !formData.AccYear} className="p-1.5 rounded border border-gray-300 bg-white hover:bg-gray-100 text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition">
                          <span className="text-sm leading-none">↻</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Enquiry Date */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Enquiry Date <span className="text-red-500">*</span></label>
                    <div className="w-1/2">
                      <input type="date" name="Edate" value={formData.Edate} onChange={handleChange} disabled={loading} className={selectClass('Edate')} />
                      {errors.Edate && <p className="text-xs text-red-500 mt-0.5">{errors.Edate}</p>}
                    </div>
                  </div>

                  {/* Standard */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Standard <span className="text-red-500">*</span></label>
                    <div className="w-1/1">
                      <select name="StandardId" value={formData.StandardId} onChange={handleChange} disabled={loading} className={selectClass('StandardId', formData.StandardId)}>
                        <option value="">-- Select Standard --</option>
                        {standardList.map((s) => (
                          <option key={s.StandardId} value={String(s.StandardId)}>{s.Standard || s.StandardName || ''}</option>
                        ))}
                      </select>
                      {errors.StandardId && <p className="text-xs text-red-500 mt-0.5">{errors.StandardId}</p>}
                    </div>
                  </div>

                  {/* Student Name */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Student Name <span className="text-red-500">*</span></label>
                    <div className="w-1/1">
                      <Textinput name="Name" value={formData.Name} onChange={handleChange} placeholder="Enter student name" error={errors.Name} disabled={loading} />
                    </div>
                  </div>

                  {/* Father's Name */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Father's Name</label>
                    <div className="w-1/1">
                      <Textinput name="FatherName" value={formData.FatherName} onChange={handleChange} placeholder="Enter father's name" disabled={loading} />
                    </div>
                  </div>

                  {/* Place */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Place</label>
                    <div className="w-1/1">
                      <select name="PlaceId" value={formData.PlaceId} onChange={handleChange} disabled={loading} className={selectClass('PlaceId', formData.PlaceId)}>
                        <option value="">-- Select Place --</option>
                        {placeList.map((p) => (
                          <option key={p.PlaceId} value={String(p.PlaceId)}>{p.Place}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Phone No */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Phone No <span className="text-red-500">*</span></label>
                    <div className="w-1/1">
                      <Textinput name="PhoneNo" value={formData.PhoneNo} onChange={handleChange} placeholder="Enter phone number" error={errors.PhoneNo} disabled={loading} />
                    </div>
                  </div>

                  {/* Mobile No */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Mobile No</label>
                    <div className="w-1/1">
                      <Textinput name="MobileNo" value={formData.MobileNo} onChange={handleChange} placeholder="Enter mobile number" disabled={loading} />
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Date of Birth</label>
                    <div className="w-1/2">
                      <input type="date" name="DOB" value={formData.DOB} onChange={handleChange} disabled={loading} className={selectClass('DOB')} />
                    </div>
                  </div>

                  {/* Last Date */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Last Date</label>
                    <div className="w-1/2">

                      <input type="date" name="Lastdate" value={formData.Lastdate} onChange={handleChange} disabled={loading} className={selectClass('Lastdate')} />
                    </div>
                  </div>

                  {/* Tentative Date */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Tentative Date</label>
                    <div className="w-1/2">
                      <input type="date" name="Tentativedate" value={formData.Tentativedate} onChange={handleChange} disabled={loading} className={selectClass('Tentativedate')} />
                    </div>
                  </div>

                  {/* Joined Status */}
                  <div className="grid grid-cols-[120px_1fr] items-center gap-0">
                    <label className="block font-medium text-gray-700 mb-0" style={{ fontSize: '13px' }}>Joined</label>
                    <div className="flex items-center">
                      <input type="checkbox" id="joinedStatus" checked={formData.JoinedStatus} onChange={(e) => setFormData((prev) => ({ ...prev, JoinedStatus: e.target.checked }))} disabled={loading} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                    </div>
                  </div>

                </div>
              </div>

              {/* Footer */}
              {/* <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-200 bg-gray-50 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('/frontoffice/admission-enquiry', { state: { menus: appMenus } })}
                  disabled={isSaving}
                  className="px-5 py-2 text-sm rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50 font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving || loading}
                  className="px-5 py-2 text-sm rounded bg-blue-600 hover:bg-blue-700 text-white font-medium disabled:opacity-50 transition"
                >
                  {isSaving ? 'Saving...' : `${isEditMode ? 'Update' : 'Save'} (Ctrl+S)`}
                </button>
              </div> */}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default AdmissionEnquiryForm