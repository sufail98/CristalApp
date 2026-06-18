import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import Textinput from '../../../../Common/LayOut/Textinput'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { FaSave, FaTimes, FaPlus, FaTrash } from 'react-icons/fa'
import StudentSelectionModal from '../StudentPermission/StudentSelectionModal'

const BRANCH_ID = 1
const ACCEPTED_FILE_TYPES = 'image/*,.pdf,.doc,.docx'

const STATUS_OPTIONS = ['Issued', 'Returned', 'Pending', 'Lost']

const emptyDetail = () => ({
  _key:            `new-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  aid:             undefined,
  certificatename: '',
  narration:       '',
  receivingdate:   '',
  returndate:      '',
  certificate:     '',
  _file:           null,
  status:          true,
})

const initialMaster = {
  admissionno: '',
}

const StudentCertificateRecordForm = () => {
  const params   = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const dispatch = useDispatch()
  const firstFieldRef = useRef(null)

  const { menus = [], recordData } = location.state || {}

  const recordId =
    params.recordId || params.id ||
    location.state?.recordData?.master?.certificaterecordid ||
    location.state?.recordData?.id ||
    location.state?.recordData?.Id ||
    null

  const userId = useSelector(
    (state) => state.auth?.userData?.id ?? state.auth?.user?.userId
  )
  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const studentsApp = apps.find((app) => app.url === 'students/dashboard')
  const appMenus    = studentsApp?.menus || menus || []
  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('studentcertificaterecord')

  const isEditMode = !!(recordId && recordId !== 'undefined')
  const pageTitle  = isEditMode ? 'Edit Certificate Record' : 'Add Certificate Record'

  const [master, setMaster]     = useState(initialMaster)
  const [details, setDetails]   = useState([emptyDetail()])
  const [loading, setLoading]   = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors]     = useState({ master: {}, details: [] })

  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)
  const [lightbox, setLightbox] = useState({ open: false, src: '', name: '' })

  const fileInputRefs = useRef({})

  /* ================= LIGHTBOX ================= */

  const Lightbox = () => {
    if (!lightbox.open) return null
    return (
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm"
        onClick={() => setLightbox({ open: false, src: '', name: '' })}
      >
        <div
          className="relative max-w-4xl max-h-[90vh] mx-4 bg-white rounded-lg shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-200 bg-gray-50">
            <span className="text-sm font-medium text-gray-700 truncate max-w-xs" title={lightbox.name}>
              {lightbox.name}
            </span>
            <div className="flex items-center gap-2 ml-4">
              <a
                href={lightbox.src}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs px-2.5 py-1 rounded border border-gray-300 text-gray-600 hover:bg-gray-100 transition"
              >
                Open original
              </a>
              <button
                onClick={() => setLightbox({ open: false, src: '', name: '' })}
                className="text-gray-400 hover:text-gray-700 text-lg leading-none font-light transition"
              >✕</button>
            </div>
          </div>
          <div className="flex items-center justify-center p-4 bg-gray-100 max-h-[80vh] overflow-auto">
            <img
              src={lightbox.src}
              alt={lightbox.name}
              className="max-w-full max-h-[75vh] object-contain rounded shadow"
            />
          </div>
        </div>
      </div>
    )
  }

  /* ================= MAP API → STATE ================= */

  const mapToState = (data) => {
    const masterData  = data.master  || data
    const detailsData = data.details || data.Details || []

    setMaster({
      admissionno:
        masterData.admissionno  ||
        masterData.AdmissionNo  ||
        masterData.Admissionno  ||
        '',
      status: masterData.status || masterData.Status || 'Issued',
    })

    const rows = detailsData.map((d) => ({
      _key:            d.aid ? `detail-${d.aid}` : `new-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      aid:             d.aid  ?? d.Aid  ?? undefined,
      certificatename: d.certificatename ?? d.CertificateName ?? '',
      narration:       d.narration       ?? d.Narration       ?? '',
      receivingdate:   d.receivingdate   ? d.receivingdate.slice(0, 10)  : '',
      returndate:      d.returndate      ? d.returndate.slice(0, 10)     : '',
      certificate:     d.certificate     ?? d.Certificate     ?? '',
      _file:           null,
      status:          d.status === true || d.status === 1,
    }))

    setDetails(rows.length ? rows : [emptyDetail()])
  }

  /* ================= FETCH ================= */

  useEffect(() => {
    if (isEditMode && recordId) {
      fetchRecord()
    } else if (recordData) {
      mapToState(recordData)
    } else {
      setTimeout(() => firstFieldRef.current?.focus(), 100)
    }
  }, [recordId, isEditMode])

  const fetchRecord = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get(`/student-certificate-record/get-by-id/${recordId}`)
      const data = res?.data?.data || res?.data
      if (data) mapToState(data)
    } catch (err) {
      console.error('Fetch Certificate Record ERROR:', err)
      showToast.error('Failed to load certificate record')
      navigate('/students/student-certificate-record')
    } finally {
      setLoading(false)
    }
  }

  /* ================= KEYBOARD SHORTCUT ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        handleSave()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [master, details])

  /* ================= MASTER HANDLERS ================= */

  const handleMasterChange = (e) => {
    const { name, value } = e.target
    setMaster((prev) => ({ ...prev, [name]: value }))
    if (errors.master[name])
      setErrors((prev) => ({ ...prev, master: { ...prev.master, [name]: '' } }))
  }

  /* ================= DETAIL HANDLERS ================= */

  const handleDetailChange = (key, field, value) => {
    setDetails((prev) =>
      prev.map((row) => (row._key === key ? { ...row, [field]: value } : row))
    )
    setErrors((prev) => {
      const idx = prev.details.findIndex((_, i) => details[i]?._key === key)
      if (idx === -1) return prev
      const detailErrors = [...prev.details]
      if (detailErrors[idx]) detailErrors[idx] = { ...detailErrors[idx], [field]: '' }
      return { ...prev, details: detailErrors }
    })
  }

  const handleFileChange = (key, e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setDetails((prev) =>
      prev.map((row) => {
        if (row._key !== key) return row
        if (row._file?.previewUrl) URL.revokeObjectURL(row._file.previewUrl)
        const isImage    = file.type.startsWith('image/')
        const previewUrl = isImage ? URL.createObjectURL(file) : null
        return { ...row, _file: { file, previewUrl, name: file.name }, certificate: file.name }
      })
    )
  }

  const handleRemoveFile = (key) => {
    setDetails((prev) =>
      prev.map((row) => {
        if (row._key !== key) return row
        if (row._file?.previewUrl) URL.revokeObjectURL(row._file.previewUrl)
        return { ...row, _file: null, certificate: '' }
      })
    )
    if (fileInputRefs.current[key]) fileInputRefs.current[key].value = ''
  }

  const addDetailRow = () => setDetails((prev) => [...prev, emptyDetail()])

  const removeDetailRow = (key) => {
    if (details.length === 1) {
      showToast.error('At least one certificate detail is required')
      return
    }
    setDetails((prev) => {
      const row = prev.find((r) => r._key === key)
      if (row?._file?.previewUrl) URL.revokeObjectURL(row._file.previewUrl)
      return prev.filter((r) => r._key !== key)
    })
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const masterErrors = {}
    const detailErrors = details.map(() => ({}))
    let valid = true

    if (!master.admissionno?.trim()) { masterErrors.admissionno = 'Required'; valid = false }

    details.forEach((row, i) => {
      if (!row.certificatename?.trim()) { detailErrors[i].certificatename = 'Required'; valid = false }
      if (!row.receivingdate)           { detailErrors[i].receivingdate   = 'Required'; valid = false }
    })

    setErrors({ master: masterErrors, details: detailErrors })
    return valid
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return
    if (!validateForm()) {
      showToast.error('Please fill all required fields')
      return
    }

    const hasFile = details.some((row) => row._file?.file)

    try {
      setIsSaving(true)

      if (hasFile) {
        const payload = new FormData()
        payload.append('admissionno', master.admissionno)
        payload.append('status',      master.status)
        payload.append('branchid',    selectedBranchId)

        if (isEditMode) {
          payload.append('modifieduser', String(userId))
        } else {
          payload.append('createduser', String(userId))
        }

        details.forEach((row, i) => {
          if (row.aid) {
            payload.append(`details[${i}][aid]`, row.aid)
          }
          payload.append(`details[${i}][certificatename]`, row.certificatename)
          payload.append(`details[${i}][narration]`,       row.narration  || '')
          payload.append(`details[${i}][receivingdate]`,   row.receivingdate)
          payload.append(`details[${i}][returndate]`,      row.returndate || '')
          payload.append(`details[${i}][status]`,          row.status ? 1 : 0)
          payload.append(`details[${i}][branchid]`,        selectedBranchId)

          if (row._file?.file) {
            payload.append(`details[${i}][certificate]`, row._file.file)
          } else if (row.certificate) {
            payload.append(`details[${i}][certificate]`, row.certificate)
          }
        })

        const config = { headers: { 'Content-Type': 'multipart/form-data' } }
        if (isEditMode) {
          await axiosInstance.post(`/student-certificate-record/update/${recordId}`, payload, config)
        } else {
          await axiosInstance.post('/student-certificate-record/store', payload, config)
        }

      } else {
        const payload = {
          admissionno: master.admissionno,
          status:      master.status,
          branchid:    selectedBranchId,
          details:     details.map((row) => ({
            ...(row.aid ? { aid: row.aid } : {}),
            certificatename: row.certificatename,
            narration:       row.narration    || null,
            receivingdate:   row.receivingdate,
            returndate:      row.returndate   || null,
            certificate:     row.certificate  || null,
            status:          row.status,
            branchid:        selectedBranchId,
          })),
        }

        if (isEditMode) {
          payload.modifieduser = String(userId)
          await axiosInstance.post(`/student-certificate-record/update/${recordId}`, payload)
        } else {
          payload.createduser = String(userId)
          await axiosInstance.post('/student-certificate-record/store', payload)
        }
      }

      showToast.success(
        isEditMode
          ? 'Certificate record updated successfully'
          : 'Certificate record added successfully'
      )
      navigate('/students/student-certificate-record', { state: { menus: appMenus } })
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(err?.response?.data?.message || 'Save failed')
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= FILE CELL RENDERER ================= */

  const renderFileCell = (row) => {
    if (row._file) {
      return (
        <div className="flex items-center gap-1 border border-gray-200 rounded px-1.5 py-1 bg-gray-50">
          {row._file.previewUrl ? (
            <img
              src={row._file.previewUrl}
              alt=""
              className="h-7 w-7 object-cover rounded shrink-0 cursor-pointer"
              onClick={() => setLightbox({ open: true, src: row._file.previewUrl, name: row._file.name })}
            />
          ) : (
            <span className="text-base leading-none shrink-0">📄</span>
          )}
          <span className="text-xs text-gray-700 truncate max-w-[90px]" title={row._file.name}>
            {row._file.name}
          </span>
          <button
            type="button"
            onClick={() => handleRemoveFile(row._key)}
            className="ml-auto text-red-400 hover:text-red-600 text-xs shrink-0"
            title="Remove"
          >✕</button>
        </div>
      )
    }

    if (row.certificate) {
      const name    = row.certificate.split('/').pop()
      const isImage = /\.(jpe?g|png|gif|webp|bmp|svg)$/i.test(name)
      return (
        <div className="flex items-center gap-1 border border-gray-200 rounded px-1.5 py-1 bg-gray-50">
          <span className="text-base leading-none shrink-0">{isImage ? '🖼️' : '📄'}</span>
          <span
            className="text-xs text-gray-700 truncate max-w-[90px] cursor-pointer hover:text-blue-600 hover:underline"
            title={name}
            onClick={() => {
              if (isImage) setLightbox({ open: true, src: row.certificate, name })
              else window.open(row.certificate, '_blank')
            }}
          >{name}</span>
          <button
            type="button"
            onClick={() => fileInputRefs.current[row._key]?.click()}
            className="ml-auto text-gray-400 hover:text-blue-500 text-xs shrink-0"
            title="Change"
          >✎</button>
          <button
            type="button"
            onClick={() => handleRemoveFile(row._key)}
            className="text-red-400 hover:text-red-600 text-xs shrink-0"
            title="Remove"
          >✕</button>
        </div>
      )
    }

    return (
      <button
        type="button"
        onClick={() => fileInputRefs.current[row._key]?.click()}
        className="w-full border border-dashed border-gray-300 rounded px-2 py-1 text-xs text-gray-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition flex items-center justify-center gap-1"
      >
        <span className="text-sm">📎</span> Upload
      </button>
    )
  }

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
    <div className="flex flex-col h-screen overflow-hidden">

      {/* ── MODALS ── */}
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={(admno) => {
          setMaster((prev) => ({ ...prev, admissionno: admno }))
          setIsStudentModalOpen(false)
          setErrors((prev) => ({ ...prev, master: { ...prev.master, admissionno: '' } }))
        }}
        branchId={selectedBranchId}
      />

      <Lightbox />

      <Navbar
        menus={appMenus}
        pageTitle="Students"
        subTitle={pageTitle}
        actionButtons={[
          {
            label: 'Close',
            onClick: () => navigate('/students/student-certificate-record', { state: { menus: appMenus } }),
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...( (isEditMode ? canEdit : canAdd) ? [{
            label: isSaving
              ? isEditMode ? 'Updating...' : 'Saving...'
              : isEditMode ? 'Update' : 'Save',
            onClick: handleSave,
            icon: <FaSave size={14} />,
            disabled: isSaving || loading,
          }] : []),
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">

          <div className="flex items-center px-5 py-3 border-b border-gray-200 shrink-0">
            <h2 className="text-sm font-semibold text-gray-800">{pageTitle}</h2>
          </div>

          {loading ? (
            <div className="flex-1 flex justify-center items-center">
              <span className="text-sm text-gray-500">Loading...</span>
            </div>
          ) : (
            <div className="flex-1 overflow-auto px-5 py-4 space-y-5">

              {/* ── MASTER SECTION ── */}
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                  Student Info
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

                  {/* Admission No */}
                  <div className="flex flex-col">
                    <label className="text-xs font-medium text-gray-600 mb-1">
                      Admission No <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-1">
                      <Textinput
                        ref={firstFieldRef}
                        name="admissionno"
                        value={master.admissionno}
                        onChange={handleMasterChange}
                        placeholder="e.g. A001"
                        error={errors.master.admissionno}
                        disabled={loading}
                        className="flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setIsStudentModalOpen(true)}
                        disabled={loading}
                        className="px-2.5 py-1.5 text-xs rounded border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-600 disabled:opacity-50 transition shrink-0"
                        title="Browse students"
                      >
                        🔍
                      </button>
                    </div>
                    {errors.master.admissionno && (
                      <p className="text-xs text-red-500 mt-0.5">{errors.master.admissionno}</p>
                    )}
                  </div>

                </div>
              </div>

              {/* ── DETAILS SECTION ── */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Certificate Details
                  </h3>
                  <button
                    type="button"
                    onClick={addDetailRow}
                    disabled={loading}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-blue-500 text-blue-600 hover:bg-blue-50 transition disabled:opacity-50"
                  >
                    <FaPlus size={10} /> Add Row
                  </button>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded">
                  <table className="min-w-full text-xs">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 w-8">#</th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 min-w-[140px]">
                          Certificate Name <span className="text-red-500">*</span>
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 min-w-[130px]">
                          Narration
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 min-w-[150px]">
                          Receiving Date <span className="text-red-500">*</span>
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 min-w-[150px]">
                          Return Date
                        </th>
                        <th className="px-3 py-2 text-left font-semibold text-gray-600 min-w-[160px]">
                          Certificate File
                        </th>
                        <th className="px-3 py-2 text-center font-semibold text-gray-600 w-16">
                          Status
                        </th>
                        <th className="px-3 py-2 text-center font-semibold text-gray-600 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {details.map((row, idx) => {
                        const rowErr = errors.details[idx] || {}
                        return (
                          <tr key={row._key} className="hover:bg-gray-50">

                            {/* # */}
                            <td className="px-3 py-2 text-gray-400">{idx + 1}</td>

                            {/* Certificate Name */}
                            <td className="px-3 py-2">
                              <Textinput
                                type="text"
                                value={row.certificatename}
                                onChange={(e) => handleDetailChange(row._key, 'certificatename', e.target.value)}
                                placeholder="e.g. TC"
                                error={rowErr.certificatename}
                                disabled={loading}
                                className="w-full"
                              />
                              {rowErr.certificatename && (
                                <p className="text-red-500 text-xs mt-0.5">{rowErr.certificatename}</p>
                              )}
                            </td>

                            {/* Narration */}
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                value={row.narration}
                                onChange={(e) => handleDetailChange(row._key, 'narration', e.target.value)}
                                placeholder="e.g. Received"
                                className="w-full border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                              />
                            </td>

                            {/* Receiving Date */}
                            <td className="px-3 py-2">
                              <Textinput
                                type="date"
                                value={row.receivingdate}
                                onChange={(e) =>
                                  handleDetailChange(row._key, 'receivingdate', e.target.value)
                                }
                                error={rowErr.receivingdate}
                                disabled={loading}
                              />
                            </td>

                            {/* Return Date */}
                            <td className="px-3 py-2">
                              <Textinput
                                type="date"
                                value={row.returndate}
                                onChange={(e) =>
                                  handleDetailChange(row._key, 'returndate', e.target.value)
                                }
                                disabled={loading}
                              />
                            </td>

                            {/* Certificate File */}
                            <td className="px-3 py-2">
                              <input
                                ref={(el) => { fileInputRefs.current[row._key] = el }}
                                type="file"
                                accept={ACCEPTED_FILE_TYPES}
                                className="hidden"
                                onChange={(e) => handleFileChange(row._key, e)}
                              />
                              {renderFileCell(row)}
                            </td>

                            {/* Status */}
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={row.status}
                                onChange={(e) => handleDetailChange(row._key, 'status', e.target.checked)}
                                className="w-4 h-4 accent-blue-600 cursor-pointer"
                              />
                            </td>

                            {/* Delete row */}
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => removeDetailRow(row._key)}
                                disabled={details.length === 1}
                                className="text-red-400 hover:text-red-600 disabled:opacity-30 transition"
                                title="Remove row"
                              >
                                <FaTrash size={12} />
                              </button>
                            </td>

                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default StudentCertificateRecordForm