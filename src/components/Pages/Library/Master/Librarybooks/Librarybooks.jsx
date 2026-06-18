import React, { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const LibraryBooks = () => {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const { t } = useTranslation()
  const userId = useSelector((state) => state.auth.userData?.id)
  const navigate = useNavigate()

  const libraryApp = apps.find((app) => app.nameKey === 'apps.library')
  const menus = libraryApp?.menus || []

  const {
    canAdd,
    canEdit,
    canDelete,
    canView,
    message,
    loading: permLoading,
    fetched: permFetched,
  } = usePermission('libraryBooks')

  /* ================= FETCH ================= */

  const fetchBooks = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/librarybooks', {
        branchId: String(BRANCH_ID),
        userId: String(userId),
      })
      console.log('Library API Response:', res.data)

setBooks(
  Array.isArray(res.data?.books)
    ? res.data.books
    : []
)
    } catch (err) {
      console.error('Fetch library books failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchBooks()
  }, [fetchBooks])

  /* ================= NAVIGATION ================= */

  const goToAdd = () => navigate('/library/books/add')

  const goToEdit = (row) =>
    navigate(`/library/books/edit/${row.BookId || row.id}`, {
      state: { editData: row },
    })

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('libraryBooksPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-librarybooks/${row.BookId || row.id}`)
      showToast.success(t('libraryBooksPage.toast.deleted'))
      await fetchBooks()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('libraryBooksPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

 const filteredBooks = books.filter(
  (item) =>
    item.BookTitle?.toLowerCase().includes(search.toLowerCase()) ||
    item.BookCode?.toLowerCase().includes(search.toLowerCase()) ||
    item.ISBN?.includes(search) ||
    item.PublisherName?.toLowerCase().includes(search.toLowerCase())
)

const defaultVisibleColumns = [
  'SNo',
  'BookCode',
  'BookTitle',
  'AuthorName',
  'CategoryName',
  'PublisherName',
  'ISBN',
  'NoofCopies',
  'ActiveStatus',
]

  /* ================= TABLE CONFIG ================= */

  const columns = [
  { key: 'SNo', label: t('common.table.slNo'), width: '70px' },
  { key: 'BookCode', label: t('libraryBooksPage.table.bookCode') },
  { key: 'BookTitle', label: t('libraryBooksPage.table.bookTitle') },
  { key: 'AuthorName', label: t('libraryBooksPage.table.authorName') },
  { key: 'JointAuthors', label: t('libraryBooksPage.table.jointAuthors') },
  { key: 'CategoryName', label: t('libraryBooksPage.table.categoryName') },
  { key: 'PublisherName', label: t('libraryBooksPage.table.publisherName') },
  { key: 'Language', label: t('libraryBooksPage.table.language') },
  { key: 'ISBN', label: t('libraryBooksPage.table.isbn') },
  { key: 'Volume', label: t('libraryBooksPage.table.volume') },
  { key: 'ClassNo', label: t('libraryBooksPage.table.classNo') },
  { key: 'Edition', label: t('libraryBooksPage.table.edition') },
  { key: 'PublishingYear', label: t('libraryBooksPage.table.publishingYear') },
  { key: 'NoofCopies', label: t('libraryBooksPage.table.noOfCopies') },
  { key: 'PurchaseRate', label: t('libraryBooksPage.table.purchaseRate') },
  { key: 'CD', label: t('libraryBooksPage.table.cd'),
    render: (val) => (val ? 'Yes' : 'No')
  },
  { key: 'Reference', label: t('libraryBooksPage.table.reference'),
    render: (val) => (val ? 'Yes' : 'No')
  },
  { key: 'RackPositiion', label: t('libraryBooksPage.table.rackPosition') },
  { key: 'Remarks', label: t('libraryBooksPage.table.remarks') },
  { key: 'ActiveStatus', label: t('libraryBooksPage.table.status'),
    render: (val) => (
      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${val ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
        {val ? 'Active' : 'Inactive'}
      </span>
    )
  },
]

  const actions = [
    ...(canEdit
      ? [{
          label: <FaEdit size={16} />,
          className: 'text-yellow-600 hover:text-yellow-800',
          onClick: goToEdit,
        }]
      : []),
    ...(canDelete
      ? [{
          label: <FaTrash size={16} />,
          className: 'text-red-600 hover:text-red-800',
          onClick: handleDelete,
        }]
      : []),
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
        pageTitle={t('apps.library')}
        subTitle={t('libraryBooksPage.title')}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: goToAdd }] : []
        }
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredBooks}
          actions={actions}
          loading={loading}
          emptyMessage={t('libraryBooksPage.empty')}
          defaultVisibleColumns={defaultVisibleColumns}
        />
      </div>
    </>
  )
}

export default LibraryBooks