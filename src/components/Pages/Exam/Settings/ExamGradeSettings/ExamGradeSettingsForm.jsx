import React, { useEffect, useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { FaSave, FaTimes } from 'react-icons/fa'

import Navbar from '../../../../Common/Navbar'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import Loading from '../../../../Common/Loading'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import Dropdown from '../../../../Common/LayOut/Dropdown'

const BRANCH_ID = 1
const LOADING = 'loading'

const FOCUSABLE_SELECTOR = [
  'input:not([disabled]):not([readonly]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"])',
  'textarea:not([disabled]):not([readonly])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

/* ================= SEARCHABLE SELECT ================= */

const SearchableSelect = ({
  value,
  onChange,
  options = [],
  placeholder = 'Select',
  error,
  disabled,
  loading,
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (!ref.current?.contains(e.target)) {
        setIsOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    if (isOpen && inputRef.current) inputRef.current.focus()
  }, [isOpen])

  const selected = options.find((o) => String(o.value) === String(value))
  const filtered = search
    ? options.filter((o) =>
        o.label?.toLowerCase().includes(search.toLowerCase())
      )
    : options

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.stopPropagation()
      if (filtered.length > 0) {
        onChange(filtered[0].value)
        setIsOpen(false)
        setSearch('')
        setTimeout(
          () => ref.current?.querySelector("[tabindex='0']")?.focus(),
          50
        )
      }
    }
    if (e.key === 'Escape') {
      setIsOpen(false)
      setSearch('')
    }
  }

  return (
    <div ref={ref} className="relative">
      <div
        tabIndex={disabled || loading ? -1 : 0}
        onClick={() => !disabled && !loading && setIsOpen(!isOpen)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            e.stopPropagation()
            if (!disabled && !loading) setIsOpen(true)
          }
        }}
        className={`w-full border-0 border-b flex justify-between items-center py-1.5 transition-colors outline-none
          ${disabled || loading ? 'bg-gray-50 cursor-not-allowed opacity-60' : 'bg-transparent cursor-pointer'}
          ${error ? 'border-red-500' : 'border-gray-300 hover:border-gray-500 focus:border-blue-500'}`}
      >
        <span
          className={`text-sm ${
            selected ? 'text-gray-900' : 'text-gray-400'
          }`}
        >
          {loading ? 'Loading...' : selected ? selected.label : placeholder}
        </span>
        <svg
          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 flex-shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>

      {isOpen && (
        <div className="absolute z-[999] w-full bg-white border border-gray-200 rounded-md mt-1 shadow-lg overflow-hidden">
          <div className="p-2 border-b border-gray-100">
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search..."
              className="w-full px-2 py-1.5 text-sm border border-gray-200 rounded focus:outline-none focus:border-blue-400 bg-gray-50"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-3 py-2.5 text-sm text-gray-400 italic">
                {search ? 'No matches found' : 'No options available'}
              </div>
            ) : (
              filtered.map((opt) => (
                <div
                  key={opt.value}
                  onClick={() => {
                    onChange(opt.value)
                    setIsOpen(false)
                    setSearch('')
                  }}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors
                    ${
                      String(opt.value) === String(value)
                        ? 'bg-blue-50 font-medium text-blue-700'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                >
                  {opt.label}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* ================= FORM ================= */

const ExamGradeSettingsForm = ({ mode = 'add' }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id: editId } = useParams()

  const userId = useSelector((state) => state.auth.userData?.id)
  const isEdit = mode === 'edit'
  const formCardRef = useRef(null)

  const examApp = apps.find((app) => app.nameKey === 'apps.exam')
  const menus = examApp?.menus || []

  const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('gradesettings')

  /* ================= STATE ================= */
  const [formData, setFormData] = useState({
    GradeSettingName: '',
    Description: '',
    GradePlanId: '',
    GradePoint: '',
    PercentageMin: '',
    PercentageMax: '',
    Result: '',
    Status: true,
  })

  const [isSaving, setIsSaving] = useState(false)
  const [pageLoading, setPageLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [gradePlanOptions, setGradePlanOptions] = useState([])
  const [gradePlanLoading, setGradePlanLoading] = useState(false)

  /* ================= AUTO-FOCUS ================= */
  useEffect(() => {
    const timer = setTimeout(() => {
      const first = formCardRef.current?.querySelector(FOCUSABLE_SELECTOR)
      first?.focus()
    }, 150)
    return () => clearTimeout(timer)
  }, [])

  /* ================= FETCH GRADE PLANS ================= */
  useEffect(() => {
    fetchGradePlans()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const fetchGradePlans = async () => {
    setGradePlanLoading(true)
    try {
      const res = await axiosInstance.get(
        `/exam-grade-plans/${BRANCH_ID}`
      )
      const data = res?.data?.data || res?.data || []
      const options = data.map((item) => ({
        value: item.GradePlanId ?? item.id,
        label:
          item.GradePlanName ??
          item.name ??
          `Plan ${item.GradePlanId ?? item.id}`,
      }))
      setGradePlanOptions(options)
    } catch (err) {
      console.error('Fetch Grade Plans ERROR:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setGradePlanLoading(false)
    }
  }

  /* ================= FETCH BY ID (EDIT) ================= */
  useEffect(() => {
    if (isEdit && editId) fetchById(editId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, editId])

  const fetchById = async (id) => {
    setPageLoading(true)
    try {
      const res = await axiosInstance.get(`/ExamGradeSettings-byid/${id}`)
      const data = res?.data?.data || res?.data || {}
      setFormData({
        GradeSettingName: data.GradeSettingName || '',
        Description: data.Description || '',
        GradePlanId: data.GradePlanId ?? '',
        GradePoint: data.GradePoint ?? '',
        PercentageMin: data.PercentageMin ?? '',
        PercentageMax: data.PercentageMax ?? '',
        Result: data.Result || '',
        Status:
          data.Status === true || data.Status === 'true' || data.Status === 1,
      })
      setErrors({})
    } catch (err) {
      console.error('Fetch ExamGradeSetting by ID ERROR:', err)
      showToast.error(t('common.messages.error'))
      navigate('/exam/settings/grade-settings')
    } finally {
      setPageLoading(false)
    }
  }

  /* ================= HANDLERS ================= */
  const handleChange = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  const handleCancel = () => navigate('/exam/settings/grade-settings')

  /* ================= KEYBOARD SHORTCUTS ================= */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault()
        handleSave()
        return
      }

      if (e.key === 'Escape') {
        handleCancel()
        return
      }

      if (e.key === 'Enter') {
        const tag = e.target.tagName.toLowerCase()
        const type = e.target.type?.toLowerCase()

        if (
          tag === 'textarea' ||
          tag === 'button' ||
          type === 'checkbox' ||
          type === 'radio'
        )
          return

        if (e.target.closest?.('.absolute.z-\\[999\\]')) return

        e.preventDefault()

        const fields = Array.from(
          formCardRef.current?.querySelectorAll(FOCUSABLE_SELECTOR) || []
        ).filter((el) => {
          const s = window.getComputedStyle(el)
          return (
            s.display !== 'none' &&
            s.visibility !== 'hidden' &&
            el.offsetParent !== null
          )
        })

        const idx = fields.indexOf(e.target)

        if (idx !== -1 && idx < fields.length - 1) {
          fields[idx + 1].focus()
        } else if (idx === fields.length - 1) {
          handleSave()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, isSaving])

  /* ================= VALIDATION ================= */
  const validate = () => {
    const newErrors = {}

    if (!formData.GradeSettingName?.trim())
      newErrors.GradeSettingName = t('common.validation.required')

    if (
      formData.GradePlanId === '' ||
      formData.GradePlanId === null ||
      formData.GradePlanId === undefined
    )
      newErrors.GradePlanId = t('common.validation.required')

    if (
      formData.GradePoint === '' ||
      formData.GradePoint === null ||
      formData.GradePoint === undefined
    )
      newErrors.GradePoint = t('common.validation.required')

    if (
      formData.PercentageMin === '' ||
      formData.PercentageMin === null ||
      formData.PercentageMin === undefined
    )
      newErrors.PercentageMin = t('common.validation.required')

    if (
      formData.PercentageMax === '' ||
      formData.PercentageMax === null ||
      formData.PercentageMax === undefined
    )
      newErrors.PercentageMax = t('common.validation.required')

    if (!formData.Result?.trim())
      newErrors.Result = t('common.validation.required')

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */
  const handleSave = async () => {
    if (isSaving || !validate()) return

    if (!userId) {
      showToast.error(t('common.messages.error'))
      return
    }

    try {
      setIsSaving(true)

      const payload = {
        GradeSettingName: formData.GradeSettingName,
        Description: formData.Description,
        GradePlanId: Number(formData.GradePlanId),
        GradePoint: Number(formData.GradePoint),
        PercentageMin: Number(formData.PercentageMin),
        PercentageMax: Number(formData.PercentageMax),
        Result: formData.Result,
        Status: formData.Status,
        branchId: BRANCH_ID,
      }

      if (isEdit) {
        await axiosInstance.post(
          `/update-ExamGradeSettings/${editId}`,
          {
            ...payload,
            ModifiedUser: userId,
          }
        )
        showToast.success(
          t('common.messages.updateSuccess', {
            item: t('menus.exam.gradesettings'),
          })
        )
      } else {
        await axiosInstance.post('/save-ExamGradeSettings', {
          ...payload,
          CreatedUser: userId,
        })
        showToast.success(
          t('common.messages.addSuccess', {
            item: t('menus.exam.gradesettings'),
          })
        )
      }

      navigate('/exam/settings/grade-settings')
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error(t('common.messages.error'))
    } finally {
      setIsSaving(false)
    }
  }

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  /* ================= UI ================= */
  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.exam')}
        subTitle={
          isEdit
            ? t('common.actions.edit')
            : t('common.actions.new')
        }
        actionButtons={[
          {
            label: t('common.actions.cancel'),
            icon: <FaTimes size={12} />,
            variant: 'secondary',
            onClick: handleCancel,
          },
          ...((isEdit ? canEdit : canAdd) ? [{
            label: isSaving
              ? t('common.actions.saving')
              : isEdit
              ? t('common.actions.update')
              : t('common.actions.save'),
            icon: <FaSave size={12} />,
            variant: 'primary',
            onClick: handleSave,
          }] : []),
        ]}
      />

      <div className="relative">
        {(pageLoading || isSaving || gradePlanLoading) && (
        <Loading/>
        )}

        <div className="mx-auto px-4 py-3">
          <div
            ref={formCardRef}
            className="max-w-2xl mx-auto bg-white rounded-lg shadow-lg border border-gray-200"
          >
            <div className="px-6 py-5 space-y-4">
              <TextInput
                label={t('menus.exam.gradesettings')}
                value={formData.GradeSettingName}
                required
                error={errors.GradeSettingName}
                onChange={(e) =>
                  handleChange('GradeSettingName', e.target.value)
                }
              />

              <TextInput
                label="Description"
                value={formData.Description}
                onChange={(e) =>
                  handleChange('Description', e.target.value)
                }
              />

              {/* ── Grade Plan + Grade Point ── */}
              <div className="grid grid-cols-2 gap-4">
                <div className="grid grid-cols-[110px_1fr] items-center gap-2">
                  <label className="text-sm font-medium text-gray-700">
                    Grade Plan{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="w-full">
                    <Dropdown
                      value={formData.GradePlanId}
                      placeholder="Select Grade Plan"
                      options={gradePlanOptions}
                      loading={gradePlanLoading}
                      searchable
                      onChange={(val) =>
                        handleChange('GradePlanId', val)
                      }
                      error={errors.GradePlanId}
                    />
                    {errors.GradePlanId && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.GradePlanId}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-[110px_1fr] items-center gap-2">
                  <label className="text-sm font-medium text-gray-700">
                    Grade Point{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="w-full">
                    <input
                      type="number"
                      value={formData.GradePoint}
                      onChange={(e) =>
                        handleChange('GradePoint', e.target.value)
                      }
                      className={`w-full border-0 border-b py-1.5 text-sm bg-transparent focus:outline-none transition-colors
                        ${
                          errors.GradePoint
                            ? 'border-red-500'
                            : 'border-gray-300 hover:border-gray-500 focus:border-blue-500'
                        }`}
                    />
                    {errors.GradePoint && (
                      <p className="text-red-500 text-xs mt-1">
                        {errors.GradePoint}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Percentage Min + Max ── */}
              <div className="grid grid-cols-2 gap-4">
                <TextInput
                  label="Percentage Min"
                  type="number"
                  value={formData.PercentageMin}
                  required
                  error={errors.PercentageMin}
                  onChange={(e) =>
                    handleChange('PercentageMin', e.target.value)
                  }
                />
                <TextInput
                  label="Percentage Max"
                  type="number"
                  value={formData.PercentageMax}
                  required
                  error={errors.PercentageMax}
                  onChange={(e) =>
                    handleChange('PercentageMax', e.target.value)
                  }
                />
              </div>

              {/* ── Result ── */}
              <div className="grid grid-cols-[130px_1fr] items-center gap-3">
                <label className="text-sm font-medium text-gray-700">
                  Result <span className="text-red-500">*</span>
                </label>
                <div className="w-full">
                  <Dropdown
                    value={formData.Result}
                    placeholder="Select Result"
                    options={[
                      { value: 'Pass', label: 'Pass' },
                      { value: 'Fail', label: 'Fail' },
                    ]}
                    onChange={(val) => handleChange('Result', val)}
                    error={errors.Result}
                  />
                  {errors.Result && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.Result}
                    </p>
                  )}
                </div>
              </div>

              {/* ── Status ── */}
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={formData.Status}
                  onChange={(e) =>
                    handleChange('Status', e.target.checked)
                  }
                  className="h-4 w-4"
                />
                <label className="ml-2 text-sm font-medium text-gray-700">
                  {t('common.status.active')}
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default ExamGradeSettingsForm
