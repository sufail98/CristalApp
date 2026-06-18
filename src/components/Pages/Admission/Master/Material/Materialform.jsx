import React, { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import { FaSave, FaTimes, FaPaperclip } from 'react-icons/fa'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import Navbar from '../../../../Common/Navbar'
import axiosInstance from '../../../../../utils/axiosConfig'
import TextInput from '../../../../Common/LayOut/Textinput'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { CKEditor } from '@ckeditor/ckeditor5-react'

const {
  ClassicEditor, Bold, Italic, Underline,
  FontFamily, FontSize, FontColor, FontBackgroundColor,
  Essentials, Paragraph, Undo
} = window.CKEDITOR

const BRANCH_ID = 1

const MaterialForm = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const userId = useSelector((state) => state.auth.userData?.id)

  const { standards: rawStandards } = useSelector((state) => state.stdDiv)
  const standardList = Array.isArray(rawStandards)
    ? rawStandards
    : Array.isArray(rawStandards?.Standard)
      ? rawStandards.Standard
      : []

  const formRef = useRef(null)
  const fileRef = useRef(null)

  const app = apps.find((app) => app.url === '/academics')
  const menus = app?.menus || []

  const mode = id ? 'edit' : 'add'
  const {
    canAdd,
    canEdit,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('material')

  const [isSaving, setIsSaving] = useState(false)
  const [loadingData, setLoadingData] = useState(false)

  const [materialFile, setMaterialFile] = useState(null)
  const [existingFile, setExistingFile] = useState('')

  const [formData, setFormData] = useState({
    StaffId: '',
    AccYear: '',
    StandardId: '',
    DivisionId: '',
    SubjectId: '',
    documentName: '',
    notes: '',
    link: '',
    favorite: false,
  })

  const [errors, setErrors] = useState({})
  const [dropdownData, setDropdownData] = useState({
    accYears: [],
    standards: [],
    divisions: [],
    subjects: [],
    staffs: [],
  })

  /* ── Sync standards/divisions from Redux (set on login) ── */
  useEffect(() => {
    if (standardList.length === 0) return
    setDropdownData((prev) => ({
      ...prev,
      standards: standardList.map((s) => ({
        label: s.Standard,
        value: Number(s.StandardId),
      })),
      divisions: standardList.flatMap((s) =>
        (s.Division || []).map((d) => ({
          label: d.Division,
          value: Number(d.DivisionId),
        }))
      ),
    }))
  }, [rawStandards])

  /* ── Load dropdowns (POST pattern from ClassChargeForm) ── */
  useEffect(() => {
    loadDropdownData()
  }, [])

  const loadDropdownData = async () => {
    try {
      setLoadingData(true)

      // ✅ Use POST with {branchId} body — same pattern as ClassChargeForm
      const [yearsRes, subjectsRes, staffRes] = await Promise.all([
        axiosInstance.post('/accyears', { branchId: BRANCH_ID, userId: null }),
        axiosInstance.post('/subjects', { branchId: BRANCH_ID, userId: null }),
        axiosInstance.post('/employees', { branchId: BRANCH_ID, userId: null }),
      ])

      const safe = (r) => {
        const d = r?.data?.data || r?.data || []
        return Array.isArray(d) ? d : []
      }

      const years = safe(yearsRes)
      const subjects = safe(subjectsRes)
      const staffs = safe(staffRes)

      // Auto-select active academic year
      const activeYear =
        years.find(
          (y) => y.status === true || y.status === 1 || y.isActive === true
        ) || years[0]

      setDropdownData((prev) => ({
        ...prev,
        accYears: years.map((item) => ({
          label: item.AccYear || item.name,
          value: Number(item.AccYearId || item.id),
        })),
        subjects: subjects.map((item) => ({
          label: item.SubjectName || item.Subject || item.name || '',
          value: Number(item.SubjectId || item.id),
        })),
        staffs: staffs.map((item) => ({
          label: item.employeeName || item.EmployeeName || item.name || '',
          value: Number(item.EmployeeId || item.employeeId || item.id),
        })),
      }))

      // Set active year in form (add mode only)
      if (!id && activeYear) {
        setFormData((prev) => ({
          ...prev,
          AccYear: Number(activeYear.AccYearId || activeYear.id),
        }))
      }

      // Fetch existing material in edit mode
      if (id && id !== 'undefined') {
        await fetchMaterialData()
      }
    } catch (err) {
      console.error('Error loading dropdown data:', err)
      showToast.error('Failed to load form data')
    } finally {
      setLoadingData(false)
    }
  }

  const filteredDivisions = standardList
    .find((s) => s.StandardId === Number(formData.StandardId))
    ?.Division?.map((d) => ({
      label: d.Division,
      value: Number(d.DivisionId),
    })) || []

  /* ── Fetch material by ID (edit mode) ── */
  const fetchMaterialData = async () => {
    try {
      if (!id || id === 'undefined') return

      const res = await axiosInstance.get(`/material-byid/${id}`)
      const data = res.data?.data || res.data

      setFormData({
        StaffId: Number(data.StaffId || data.staffId || data.employeeId) || '',
        AccYear: Number(data.AccYear || data.accYearId) || '',
        StandardId: Number(data.StandardId || data.standardId) || '',
        DivisionId: Number(data.DivisionId || data.divisionId) || '',
        SubjectId: Number(data.SubjectId || data.subjectId) || '',
        documentName: data.documentName || data.document_name || '',
        notes: data.notes || '',
        link: data.link || '',
        favorite: data.favorite || false,
      })

      if (data.Material || data.material) {
        setExistingFile(data.Material || data.material)
      }
    } catch (err) {
      console.error('Fetch material failed:', err)
      showToast.error('Failed to load material')
    }
  }

  /* ── Handlers ── */
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    const newValue = type === 'checkbox' ? checked : value
    setFormData((prev) => ({ ...prev, [name]: newValue }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleDropdownChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null
    setMaterialFile(file)
    if (errors.Material) setErrors((prev) => ({ ...prev, Material: '' }))
  }

  const validate = () => {
    const newErrors = {}
    if (mode === 'add' && !materialFile) newErrors.Material = 'Material file is required'
    if (!formData.documentName?.trim()) newErrors.documentName = 'Document Name is required'
    if (!formData.StandardId) newErrors.StandardId = 'Standard is required'
    if (!formData.DivisionId) newErrors.DivisionId = 'Division is required'
    if (!formData.SubjectId) newErrors.SubjectId = 'Subject is required'
    if (!formData.AccYear) newErrors.AccYear = 'Acc Year is required'
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return false
    }
    return true
  }

  const clearForm = () => {
    setFormData({
      StaffId: '',
      AccYear: dropdownData.accYears.find((y) => y.isActive)?.value || '',
      StandardId: '',
      DivisionId: '',
      SubjectId: '',
      documentName: '',
      notes: '',
      link: '',
      favorite: false,
    })
    setMaterialFile(null)
    setExistingFile('')
    if (fileRef.current) fileRef.current.value = ''
    setErrors({})
  }

  const buildFormData = () => {
    const fd = new FormData()
    if (materialFile) fd.append('Material', materialFile)
    fd.append('StaffId', formData.StaffId || '')
    fd.append('AccYear', formData.AccYear)
    fd.append('StandardId', formData.StandardId)
    fd.append('DivisionId', formData.DivisionId)
    fd.append('SubjectId', formData.SubjectId)
    fd.append('branchId', String(BRANCH_ID))
    fd.append('documentName', formData.documentName)
    fd.append('notes', formData.notes)
    fd.append('link', formData.link)
    fd.append('favorite', formData.favorite ? 1 : 0)
    fd.append(
      mode === 'add' ? 'CreatedUser' : 'ModifiedUser',
      String(userId || 'Admin'),
    )
    return fd
  }

  const handleSaveClick = async () => {
    if (isSaving || !validate()) return
    try {
      setIsSaving(true)
      const fd = buildFormData()
      if (mode === 'add') {
        await axiosInstance.post('/save-material', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        showToast.success('Study Material added successfully')
      } else {
        await axiosInstance.post(`/update-material/${id}`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        showToast.success('Study Material updated successfully')
      }
      navigate('/admission/master/material')
    } catch (err) {
      console.error('Save failed:', err?.response?.data || err)
      showToast.error('Error occurred while saving')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    await handleSaveClick()
  }

  const fileLabel = materialFile
    ? materialFile.name
    : existingFile
      ? existingFile.split('/').pop()
      : 'Choose file…'

  /* ── Guards ── */
  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  if (mode === 'add' && !canAdd) return <NoAccess message={message.view} />
  if (mode === 'edit' && !canEdit) return <NoAccess message={message.view} />

  return (
    <div className="overflow-auto min-h-screen">
      <Navbar
        menus={menus}
        pageTitle="Students"
        subTitle={mode === 'add' ? 'New Study Material' : 'Edit Study Material'}
        actionButtons={[
          {
            label: 'Cancel',
            onClick: () => navigate('/admission/master/material'),
            icon: <FaTimes size={14} />,
            variant: 'outline',
            disabled: isSaving,
          },
          {
            label: isSaving ? 'Saving...' : 'Save',
            onClick: handleSaveClick,
            icon: <FaSave size={14} />,
            disabled: isSaving,
          },
        ]}
      />

      <div className="mx-auto p-4">
        <form ref={formRef} onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">

            {/* Acc Year */}
            <Dropdown
              label="Acc Year"
              options={dropdownData.accYears}
              value={formData.AccYear}
              required
              disabled={true}
              error={errors.AccYear}
              onChange={(value) => handleDropdownChange('AccYear', value)}
              searchable
              emptyMessage="No data"
            />

            {/* Standard */}
            <Dropdown
              label="Standard"
              options={dropdownData.standards}
              value={formData.StandardId}
              required
              error={errors.StandardId}
              onChange={(value) => {
                setFormData((prev) => ({ ...prev, StandardId: value, DivisionId: '' }))
                if (errors.StandardId) setErrors((prev) => ({ ...prev, StandardId: '' }))
              }}
              searchable
              emptyMessage="No data"
            />

            {/* Division */}
            <div className="flex flex-col gap-1">
              <Dropdown
                label="Division"
                options={filteredDivisions}
                value={formData.DivisionId}
                required
                error={errors.DivisionId}
                onChange={(value) => handleDropdownChange('DivisionId', value)}
                searchable
                emptyMessage={formData.StandardId ? 'No divisions found' : 'Select Standard first'}
                disabled={!formData.StandardId}
              />
              {!formData.StandardId && (
                <p className="text-xs text-gray-400 -mt-1">Select Standard first</p>
              )}
            </div>

            {/* Subject */}
            <Dropdown
              label="Subject"
              options={dropdownData.subjects}
              value={formData.SubjectId}
              required
              error={errors.SubjectId}
              onChange={(value) => handleDropdownChange('SubjectId', value)}
              searchable
              emptyMessage={loadingData ? 'Loading...' : 'No data'}
            />

            {/* Staff */}
            <Dropdown
              label="Staff"
              options={dropdownData.staffs}
              value={formData.StaffId}
              error={errors.StaffId}
              onChange={(value) => handleDropdownChange('StaffId', value)}
              searchable
              emptyMessage={loadingData ? 'Loading...' : 'No data'}
            />

            {/* Document Name */}
            <TextInput
              label="Document Name"
              name="documentName"
              value={formData.documentName}
              required
              error={errors.documentName}
              onChange={handleChange}
              placeholder="Enter document name"
            />

            {/* Material — file upload */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">
                Study Material <span className="text-red-500">*</span>
              </label>
              <div
                className={`flex items-center gap-2 border rounded-md px-3 py-2 text-sm bg-white hover:bg-gray-50 transition cursor-pointer ${errors.Material ? 'border-red-500' : 'border-gray-300'
                  }`}
                onClick={() => fileRef.current?.click()}
              >
                <FaPaperclip size={13} className="text-gray-400 shrink-0" />
                <span className={`truncate ${materialFile || existingFile ? 'text-gray-800' : 'text-gray-400'}`}>
                  {fileLabel}
                </span>
              </div>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={handleFileChange}
                 accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              />
              {errors.Material && (
                <p className="text-xs text-red-500 mt-0.5">{errors.Material}</p>
              )}
              <p className="text-xs text-gray-500">
                File types: pdf, doc, docx, jpg, jpeg, png.
              </p>
            </div>

            {/* Link */}
            <TextInput
              label="Link"
              name="link"
              value={formData.link}
              error={errors.link}
              onChange={handleChange}
              placeholder="https://example.com/resource"
            />

            {/* Notes */}
            {/* Notes */}
            <div className="flex flex-col gap-1 md:col-span-4">
              <label className="text-sm font-medium text-gray-700">Notes</label>
              <CKEditor
                editor={ClassicEditor}
                data={formData.notes}
                config={{
                  plugins: [
                    Essentials, Bold, Italic, Underline,
                    FontFamily, FontSize, FontColor, FontBackgroundColor,
                    Paragraph, Undo
                  ],
                  toolbar: [
                    'bold', 'italic', 'underline', '|',
                    'fontFamily', 'fontSize', 'fontColor', 'fontBackgroundColor', '|',
                    'undo', 'redo'
                  ],
                  fontFamily: {
                    options: [
                      'default',
                      'Arial, Helvetica, sans-serif',
                      'Courier New, Courier, monospace',
                      'Georgia, serif',
                      'Times New Roman, Times, serif',
                      'Trebuchet MS, Helvetica, sans-serif',
                      'Verdana, Geneva, sans-serif',
                    ]
                  }
                }}
                onChange={(_, editor) =>
                  setFormData((prev) => ({ ...prev, notes: editor.getData() }))
                }
              />
              {errors.notes && (
                <p className="text-xs text-red-500 mt-1">{errors.notes}</p>
              )}
            </div>

          </div>

          {/* Checkboxes */}
          <div className="mt-8 flex items-center gap-6">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="favorite"
                checked={formData.favorite}
                onChange={handleChange}
                className="w-4 h-4 rounded border-gray-300 accent-yellow-400"
              />
              <span className="text-sm font-medium text-gray-700">Favourite</span>
            </label>
          </div>
        </form>
      </div>
    </div>
  )
}

export default MaterialForm