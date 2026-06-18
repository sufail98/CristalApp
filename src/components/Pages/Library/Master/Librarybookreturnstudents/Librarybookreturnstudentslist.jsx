import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const LibraryBookReturnStudentsList = () => {
  const [records, setRecords]                 = useState([])
  const [filteredRecords, setFilteredRecords] = useState([])
  const [loading, setLoading]                 = useState(false)
  const [search, setSearch]                   = useState('')

  const navigate = useNavigate()

  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID
  const userId =
    useSelector((state) => state.auth?.userData?.id || state.auth?.user?.userId || 'admin')

  const libraryApp = apps.find((app) => app.nameKey === 'apps.library')
  const menus      = libraryApp?.menus || []

  const {
    canAdd, canEdit, canDelete, canView,
    message, loading: permLoading, fetched: permFetched,
  } = usePermission('librarybookreturnstuents')

  /* ================= FETCH ================= */

  const fetchRecords = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/libraryBookReturnStudents', {
        branchId: String(selectedBranchId),
        userId:   String(userId),
      })
      let data = res?.data?.data || res?.data || []
      if (!Array.isArray(data)) data = []
      setRecords(data)
      setFilteredRecords(data)
    } catch (err) {
      console.error('Fetch Book Return Students ERROR:', err)
      showToast.error('Failed to fetch book return records')
      setRecords([])
      setFilteredRecords([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRecords()
  }, [])

  /* ================= SEARCH ================= */

  useEffect(() => {
    if (!search) {
      setFilteredRecords(records)
    } else {
      const s = search.toLowerCase()
      setFilteredRecords(
        records.filter(
          (r) =>
            r.BookReturnNo?.toLowerCase().includes(s) ||
            r.Admno?.toLowerCase().includes(s)        ||
            r.BookIssueId?.toString().includes(s)     ||
            r.AccYear?.toLowerCase().includes(s)
        )
      )
    }
  }, [search, records])

  /* ================= HANDLERS ================= */

  const handleAdd = () => {
    navigate('/library/book-return-students/add', { state: { menus } })
  }

  const handleEdit = (row) => {
    console.log('RETURN STUDENT ROW:', JSON.stringify(row))
    const id = row.BookReturnId ?? row.bookReturnId ?? row.id
    navigate(`/library/book-return-students/edit/${id}`, {
      state: { returnData: row, menus, isEdit: true },
    })
  }

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text:  'Delete this book return record?',
      icon:  'warning',
      showCancelButton:   true,
      confirmButtonText:  'Delete',
      cancelButtonText:   'Cancel',
      confirmButtonColor: '#d33',
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.BookReturnId ?? row.bookReturnId ?? row.id
      await axiosInstance.get(`/delete-libraryBookReturnStudents/${id}`)
      showToast.success('Book return record deleted successfully')
      setRecords((prev) =>
        prev.filter(
          (r) => (r.BookReturnId ?? r.bookReturnId ?? r.id) !== id
        )
      )
    } catch (err) {
      console.error('Delete ERROR:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete record')
    } finally {
      setLoading(false)
    }
  }

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    { key: 'SNo',          label: 'Sl No',         width: '70px' },
    {
      key: 'BookReturnNo',
      label: 'Return No',
      width: '130px',
      render: (v) => v || '-',
    },
    {
      key: 'Admno',
      label: 'Adm No',
      width: '130px',
      render: (v) => v || '-',
    },
    {
      key: 'StudentName',
      label: 'Student Name',
      width: '150px',
      align: 'center',
      render: (v) => v || '-',
    },
    {
      key: 'ReturnDate',
      label: 'Return Date',
      align: 'center',
      width: '130px',
      render: (v) => {
        if (!v) return '-'
        return new Date(v).toLocaleDateString('en-GB', {
          day: '2-digit', month: 'short', year: 'numeric',
        }).replace(/ /g, '-')
      },
    },
    {
      key: 'Status',
      label: 'Status',
      width: '100px',
      align: 'center',
      render: (v) => (
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
            v ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
          }`}
        >
          {v ? 'Active' : 'Inactive'}
        </span>
      ),
    },
  ]

  const actions = [
    ...(canEdit ? [{
      label:     'Edit',
      icon:      <FaEdit className="w-4 h-4" />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick:   handleEdit,
    }] : []),
    ...(canDelete ? [{
      label:     'Delete',
      icon:      <FaTrash className="w-4 h-4" />,
      className: 'text-red-600 hover:text-red-800',
      onClick:   handleDelete,
      danger:    true,
    }] : []),
  ]

  /* ================= RENDER ================= */

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <div>
      <Navbar
        menus={menus}
        pageTitle="Library"
        subTitle="Book Return — Students"
        actionButtons={[
          ...(canAdd ? [{
            label:   'New Return',
            onClick: handleAdd,
            variant: 'primary',
            icon: (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            ),
          }] : []),
          {
            label:    'Refresh',
            onClick:  fetchRecords,
            disabled: loading,
            variant:  'outline',
            icon: (
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            ),
          },
        ]}
      />

      <div className="bg-white rounded-lg px-4 py-3 mb-3 flex justify-center">
        <TextInput
          label="Search by Return No, Adm No, Issue ID, or Acc Year"
          placeholder="Type to search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md"
        />
      </div>

      <ContentTable
        columns={columns}
        data={filteredRecords}
        loading={loading}
        maxHeight="70vh"
        emptyMessage="No book return records found"
        actions={actions}
      />
    </div>
  )
}

export default LibraryBookReturnStudentsList