import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Navbar from '../../../../Common/Navbar'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import { FaSave, FaTimes, FaPlus, FaTrash } from 'react-icons/fa'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const INITIAL_BOOK_DETAIL = {
  BookDetailsId: null,
  BookNo: '',
  IssuedStatus: false,
  ActiveStatus: true,
}

const INITIAL_FORM = {
  BookCode: '',
  BookTitle: '',
  AuthorId: '',
  JointAuthors: '',
  LanguageId: '',
  CategoryId: '',
  PurchaseRate: '',
  ISBN: '',
  Volume: '',
  Edition: '',
  ClassNo: '',
  PublisherId: '',
  CD: 'No',
  PublishingYear: '',
  Reference: '',
  NoofCopies: '',
  RackPositiion: '',
  Remarks: '',
  ActiveStatus: true,
}

const LibraryBooksForm = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams()
  const location = useLocation()
  const userId = useSelector((state) => state.auth.userData?.id)

  const mode = id ? 'edit' : 'add'
  const editData = location.state?.editData || null

  const [formData, setFormData] = useState(INITIAL_FORM)
  const [bookDetails, setBookDetails] = useState([{ ...INITIAL_BOOK_DETAIL }])
  const [errors, setErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)

  const [authors, setAuthors] = useState([])
  const [publishers, setPublishers] = useState([])
  const [categories, setCategories] = useState([])
  const [languages, setLanguages] = useState([])

  const libraryApp = apps.find((app) => app.nameKey === 'apps.library')
  const menus = libraryApp?.menus || []

  const {
    canAdd,
    canEdit,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('libraryBooks')

  const pageTitle =
    mode === 'add'
      ? t('libraryBooksPage.form.addTitle')
      : t('libraryBooksPage.form.editTitle')

  /* ========== Fetch dropdowns ========== */

  const fetchDropdowns = useCallback(async () => {
    try {
      const [authRes, pubRes, catRes, langRes] = await Promise.all([
        axiosInstance.post('/libraryauthors', {
          branchId: String(BRANCH_ID),
          userId: String(userId),
        }),
        axiosInstance.post('/librarypublishers', {
          branchId: String(BRANCH_ID),
          userId: String(userId),
        }),
        axiosInstance.post('/librarycategories', {
          branchId: String(BRANCH_ID),
          userId: String(userId),
        }),
        axiosInstance.post('/languages', {
          branchId: Number(BRANCH_ID),
          userId: null,
        }),
      ])
      setAuthors(authRes.data?.data || authRes.data || [])
      setPublishers(pubRes.data?.data || pubRes.data || [])
      setCategories(catRes.data?.data || catRes.data || [])
      setLanguages(langRes.data?.data || langRes.data || [])
    } catch (err) {
      console.error('Fetch dropdowns failed:', err)
    }
  }, [userId])

  /* ========== Load edit data ========== */
  // Strategy:
  //   1. Immediately populate master fields from editData (passed via router state from list)
  //   2. Try the byId API for BookDetails — if it fails (backend still pending), form still works
  
const loadEditData = useCallback(async () => {
  if (mode !== 'edit' || !id) return

  try {
    const res = await axiosInstance.get(
      `get-librarybooksanddetails-byId/${id}`
    )


    const response = res || {}
    console.log(response);
    

    // support both formats
    const data = response.data ? response.data : response

   const details = Array.isArray(response.BookDetails)
  ? response.BookDetails
  : Array.isArray(response?.BookDetails)
  ? response.BookDetails
  : []  

    setFormData({
      BookCode: data.BookCode || '',
      BookTitle: data.BookTitle || '',
      AuthorId: data.AuthorId ?? '',
      JointAuthors: data.JointAuthors || '',
      LanguageId: data.LanguageId ?? '',
      CategoryId: data.CategoryId ?? '',
      PurchaseRate: data.PurchaseRate ?? '',
      ISBN: data.ISBN || '',
      Volume: data.Volume || '',
      Edition: data.Edition || '',
      ClassNo: data.ClassNo || '',
      PublisherId: data.PublisherId ?? '',
      CD: data.CD || 'No',
      PublishingYear: data.PublishingYear || '',
      Reference: data.Reference || '',
      NoofCopies: data.NoofCopies ?? '',
      RackPositiion: data.RackPositiion || '',
      Remarks: data.Remarks || '',
      ActiveStatus: data.ActiveStatus ?? true,
    })

   console.log('BOOK DETAILS:', details)

setBookDetails(
  details.length > 0
    ? details.map((d) => ({
        BookDetailsId: d.BookDetailsId || null,
        BookNo: d.BookNo || '',
        IssuedStatus: d.IssuedStatus ?? false,
        ActiveStatus: d.ActiveStatus ?? true,
      }))
    : [{ ...INITIAL_BOOK_DETAIL }]
)
  } catch (err) {
    console.error('Load edit data failed:', err)
  }
}, [mode, id])
  useEffect(() => {
    const init = async () => {
      await fetchDropdowns()  // wait for dropdown options first
      await loadEditData()    // then set selected values — avoids race condition
    }
    init()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /* ========== Handlers ========== */

  const handleChange = useCallback((key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: '' }))
  }, [])

  const handleDetailChange = useCallback((index, key, value) => {
    setBookDetails((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [key]: value }
      return updated
    })
  }, [])

  const addBookDetail = () => {
    setBookDetails((prev) => [...prev, { ...INITIAL_BOOK_DETAIL }])
  }

  const removeBookDetail = (index) => {
    setBookDetails((prev) => prev.filter((_, i) => i !== index))
  }

  /* ========== Validation ========== */

  const validate = useCallback(() => {
    const newErrors = {}

    if (!formData.BookCode.trim())
      newErrors.BookCode = t('common.validation.required', {
        field: t('libraryBooksPage.form.bookCode'),
      })

    if (!formData.BookTitle.trim())
      newErrors.BookTitle = t('common.validation.required', {
        field: t('libraryBooksPage.form.bookTitle'),
      })

    if (!formData.AuthorId)
      newErrors.AuthorId = t('common.validation.required', {
        field: t('libraryBooksPage.form.author'),
      })

    if (!formData.CategoryId)
      newErrors.CategoryId = t('common.validation.required', {
        field: t('libraryBooksPage.form.category'),
      })

    if (!formData.PublisherId)
      newErrors.PublisherId = t('common.validation.required', {
        field: t('libraryBooksPage.form.publisher'),
      })

    if (!formData.NoofCopies)
      newErrors.NoofCopies = t('common.validation.required', {
        field: t('libraryBooksPage.form.noOfCopies'),
      })

    bookDetails.forEach((detail, idx) => {
      if (!detail.BookNo.trim()) {
        newErrors[`BookNo_${idx}`] = t('common.validation.required', {
          field: t('libraryBooksPage.form.bookNo'),
        })
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }, [formData, bookDetails, t])

  /* ========== Payload ========== */

  const buildPayload = () => ({
  BookCode: formData.BookCode.trim(),
  BookTitle: formData.BookTitle.trim(),

  AuthorId: formData.AuthorId
    ? Number(formData.AuthorId)
    : null,

  JointAuthors: formData.JointAuthors.trim(),

  LanguageId: formData.LanguageId
    ? Number(formData.LanguageId)
    : null,

  CategoryId: formData.CategoryId
    ? Number(formData.CategoryId)
    : null,

  PurchaseRate:
    formData.PurchaseRate !== ''
      ? Number(formData.PurchaseRate)
      : null,

  ISBN: formData.ISBN.trim(),

  Volume:
    formData.Volume !== ''
      ? Number(formData.Volume)
      : null,

  Edition:
    formData.Edition !== ''
      ? Number(formData.Edition)
      : null,

  ClassNo: formData.ClassNo.trim(),

  PublisherId:
    formData.PublisherId !== ''
      ? Number(formData.PublisherId)
      : null,

  CD: formData.CD,

  PublishingYear:
    formData.PublishingYear !== ''
      ? Number(formData.PublishingYear)
      : null,

  Reference: formData.Reference.trim(),

  NoofCopies:
    formData.NoofCopies !== ''
      ? Number(formData.NoofCopies)
      : null,

  RackPositiion: formData.RackPositiion.trim(),

  Remarks: formData.Remarks.trim(),

  ActiveStatus: formData.ActiveStatus,

  branchId: BRANCH_ID,

  BookDetails: bookDetails.map((d) => ({
    ...(d.BookDetailsId
      ? { BookDetailsId: Number(d.BookDetailsId) }
      : {}),

    BookNo: d.BookNo.trim(),

    IssuedStatus: Boolean(d.IssuedStatus),

    ActiveStatus: Boolean(d.ActiveStatus),
  })),
})

  const createBook = async () =>
    axiosInstance.post('/save-librarybooksanddetails', {
      ...buildPayload(),
      CreatedUser: String(userId),
    })

  const updateBook = async () =>
    axiosInstance.post(`/update-librarybooksanddetails/${id}`, {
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
        await createBook()
        showToast.success(t('libraryBooksPage.toast.added'))
      } else {
        await updateBook()
        showToast.success(t('libraryBooksPage.toast.updated'))
      }
      navigate('/library/books')
    } catch (err) {
      console.error('Save library book failed:', err)
      const serverMsg =
        err?.response?.data?.message || t('libraryBooksPage.toast.error')
      showToast.error(serverMsg)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => navigate('/library/books')

  /* ========== Shared classes ========== */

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

      <Navbar
        menus={menus}
        pageTitle={t('apps.library')}
        subTitle={pageTitle}
        actionButtons={[
          {
            label: t('common.actions.close'),
            onClick: handleCancel,
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          ...((mode === 'edit' ? canEdit : canAdd)
            ? [
                {
                  label: isSaving
                    ? t('common.actions.saving')
                    : mode === 'edit'
                    ? t('common.actions.update')
                    : t('common.actions.save'),
                  onClick: handleSave,
                  icon: <FaSave size={14} />,
                  disabled: isSaving,
                },
              ]
            : []),
        ]}
      />

      <div className="flex-1 flex flex-col overflow-hidden p-3">
        <div className="flex-1 flex flex-col bg-white rounded shadow-sm overflow-hidden">
          <div className="flex-1 overflow-auto px-5 py-4 space-y-6">

            {/* ── Master Fields ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">

              {/* Book Code */}
              <TextInput
                label={t('libraryBooksPage.form.bookCode')}
                value={formData.BookCode}
                required
                error={errors.BookCode}
                onChange={(e) => handleChange('BookCode', e.target.value)}
              />

              {/* Book Title */}
              <div className="lg:col-span-2">
                <TextInput
                  label={t('libraryBooksPage.form.bookTitle')}
                  value={formData.BookTitle}
                  required
                  error={errors.BookTitle}
                  onChange={(e) => handleChange('BookTitle', e.target.value)}
                />
              </div>

              {/* Author */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryBooksPage.form.author')}
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <select
                  value={formData.AuthorId}
                  onChange={(e) => handleChange('AuthorId', e.target.value)}
                  className={selectClass('AuthorId')}
                >
                  <option value="">{t('common.select')}</option>
                  {authors.map((a) => (
                    <option key={a.AuthorId} value={a.AuthorId}>
                      {a.AuthorName}
                    </option>
                  ))}
                </select>
                {errors.AuthorId && (
                  <span className="text-xs text-red-500">{errors.AuthorId}</span>
                )}
              </div>

              {/* Joint Authors */}
              <TextInput
                label={t('libraryBooksPage.form.jointAuthors')}
                value={formData.JointAuthors}
                onChange={(e) => handleChange('JointAuthors', e.target.value)}
              />

              {/* Language */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryBooksPage.form.language')}
                </label>
                <select
                  value={formData.LanguageId}
                  onChange={(e) => handleChange('LanguageId', e.target.value)}
                  className={selectClass('LanguageId')}
                >
                  <option value="">{t('common.select')}</option>
                  {languages.map((l) => (
  <option key={l.LanguageId} value={l.LanguageId}>
    {l.Language}
  </option>
))}
                </select>
              </div>

              {/* Category */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryBooksPage.form.category')}
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <select
                  value={formData.CategoryId}
                  onChange={(e) => handleChange('CategoryId', e.target.value)}
                  className={selectClass('CategoryId')}
                >
                  <option value="">{t('common.select')}</option>
                  {categories.map((c) => (
                    <option key={c.CategoryId} value={c.CategoryId}>
                      {c.CategoryName}
                    </option>
                  ))}
                </select>
                {errors.CategoryId && (
                  <span className="text-xs text-red-500">{errors.CategoryId}</span>
                )}
              </div>

              {/* Publisher */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryBooksPage.form.publisher')}
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <select
                  value={formData.PublisherId}
                  onChange={(e) => handleChange('PublisherId', e.target.value)}
                  className={selectClass('PublisherId')}
                >
                  <option value="">{t('common.select')}</option>
                  {publishers.map((p) => (
                    <option key={p.PublisherId} value={p.PublisherId}>
                      {p.PublisherName}
                    </option>
                  ))}
                </select>
                {errors.PublisherId && (
                  <span className="text-xs text-red-500">{errors.PublisherId}</span>
                )}
              </div>

              {/* Purchase Rate */}
              <TextInput
                label={t('libraryBooksPage.form.purchaseRate')}
                value={formData.PurchaseRate}
                type="number"
                min="0"
                step="0.01"
                onChange={(e) => handleChange('PurchaseRate', e.target.value)}
              />

              {/* ISBN */}
              <TextInput
                label={t('libraryBooksPage.form.isbn')}
                value={formData.ISBN}
                onChange={(e) => handleChange('ISBN', e.target.value)}
              />

              {/* Volume */}
              <TextInput
                label={t('libraryBooksPage.form.volume')}
                value={formData.Volume}
                onChange={(e) => handleChange('Volume', e.target.value)}
              />

              {/* Edition */}
              <TextInput
                label={t('libraryBooksPage.form.edition')}
                value={formData.Edition}
                onChange={(e) => handleChange('Edition', e.target.value)}
              />

              {/* Class No */}
              <TextInput
                label={t('libraryBooksPage.form.classNo')}
                value={formData.ClassNo}
                onChange={(e) => handleChange('ClassNo', e.target.value)}
              />

              {/* CD */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryBooksPage.form.cd')}
                </label>
                <select
                  value={formData.CD}
                  onChange={(e) => handleChange('CD', e.target.value)}
                  className={selectClass('CD')}
                >
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              {/* Publishing Year */}
              <TextInput
                label={t('libraryBooksPage.form.publishingYear')}
                value={formData.PublishingYear}
                onChange={(e) => handleChange('PublishingYear', e.target.value)}
              />

              {/* Reference */}
              <TextInput
                label={t('libraryBooksPage.form.reference')}
                value={formData.Reference}
                onChange={(e) => handleChange('Reference', e.target.value)}
              />

              {/* No of Copies */}
              <TextInput
                label={t('libraryBooksPage.form.noOfCopies')}
                value={formData.NoofCopies}
                required
                type="number"
                min="1"
                step="1"
                error={errors.NoofCopies}
                onChange={(e) => handleChange('NoofCopies', e.target.value)}
              />

              {/* Rack Position */}
              <TextInput
                label={t('libraryBooksPage.form.rackPosition')}
                value={formData.RackPositiion}
                onChange={(e) => handleChange('RackPositiion', e.target.value)}
              />

              {/* Remarks */}
              <div className="lg:col-span-2 flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  {t('libraryBooksPage.form.remarks')}
                </label>
                <textarea
                  value={formData.Remarks}
                  rows={2}
                  onChange={(e) => handleChange('Remarks', e.target.value)}
                  className="border border-gray-300 rounded px-2 py-1.5 text-sm
                             focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                />
              </div>

              {/* Active Status */}
              <div className="flex items-center gap-3">
                <input
                  id="activeStatus"
                  type="checkbox"
                  checked={formData.ActiveStatus}
                  onChange={(e) => handleChange('ActiveStatus', e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
                <label
                  htmlFor="activeStatus"
                  className="text-xs font-medium text-gray-600 cursor-pointer select-none"
                >
                  {t('libraryBooksPage.form.activeStatus')}
                </label>
              </div>

            </div>

            {/* ── Book Details (copies) ── */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold text-gray-700">
                  {t('libraryBooksPage.form.bookDetails')}
                </h3>
                <button
                  type="button"
                  onClick={addBookDetail}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-600 text-white
                             rounded hover:bg-blue-700 transition-colors"
                >
                  <FaPlus size={11} />
                  {t('common.actions.addRow')}
                </button>
              </div>

              <div className="border border-gray-200 rounded overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 w-12">#</th>
                      <th className="px-3 py-2 text-left text-xs font-medium text-gray-500">
                        {t('libraryBooksPage.form.bookNo')}
                        <span className="text-red-500 ml-1">*</span>
                      </th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 w-28">
                        {t('libraryBooksPage.form.issuedStatus')}
                      </th>
                      <th className="px-3 py-2 text-center text-xs font-medium text-gray-500 w-28">
                        {t('libraryBooksPage.form.activeStatus')}
                      </th>
                      <th className="px-3 py-2 w-12"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookDetails.map((detail, index) => (
                      <tr key={index} className="border-t border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-400 text-xs">{index + 1}</td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            value={detail.BookNo}
                            onChange={(e) =>
                              handleDetailChange(index, 'BookNo', e.target.value)
                            }
                            className={`w-full border rounded px-2 py-1 text-sm focus:outline-none
                              focus:ring-1 focus:ring-blue-500
                              ${errors[`BookNo_${index}`] ? 'border-red-500' : 'border-gray-300'}`}
                            placeholder="e.g. BOOK-001"
                          />
                          {errors[`BookNo_${index}`] && (
                            <span className="text-xs text-red-500">
                              {errors[`BookNo_${index}`]}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={detail.IssuedStatus}
                            onChange={(e) =>
                              handleDetailChange(index, 'IssuedStatus', e.target.checked)
                            }
                            className="w-4 h-4 accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={detail.ActiveStatus}
                            onChange={(e) =>
                              handleDetailChange(index, 'ActiveStatus', e.target.checked)
                            }
                            className="w-4 h-4 accent-blue-600 cursor-pointer"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          {bookDetails.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeBookDetail(index)}
                              className="text-red-500 hover:text-red-700 transition-colors"
                            >
                              <FaTrash size={13} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default LibraryBooksForm