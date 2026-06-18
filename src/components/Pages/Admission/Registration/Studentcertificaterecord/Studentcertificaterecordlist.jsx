import React, { useEffect, useState, useMemo } from 'react'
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

const StudentCertificateRecordList = () => {
  const [records, setRecords]                 = useState([])
  const [filteredRecords, setFilteredRecords] = useState([])
  const [loading, setLoading]                 = useState(false)
  const [search, setSearch]                   = useState('')

  const navigate = useNavigate()

  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID
const userId = useSelector(
  (state) => state.auth?.userData?.id ?? state.auth?.user?.userId
)

  const studentsApp = apps.find((app) => app.url === 'students/dashboard')
  const menus       = studentsApp?.menus || []
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('studentcertificaterecord')

  /* ================= FETCH ================= */
  const fetchRecords = async () => {
    try {
      setLoading(true)
const res = await axiosInstance.post(
  `/student-certificate-record/branch`,
  { branchId: selectedBranchId, userId: String(userId) }
)
let data = res?.data?.data || res?.data || []
if (!Array.isArray(data)) data = []
console.log('API response sample:', JSON.stringify(data[0], null, 2)) // ← check structure
setRecords(data)
setFilteredRecords(data)
    } catch (err) {
      console.error('Fetch Certificate Records ERROR:', err)
      showToast.error('Failed to fetch certificate records')
      setRecords([])
      setFilteredRecords([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchRecords() }, [])

  /* ================= SEARCH ================= */
  useEffect(() => {
    if (!search) {
      setFilteredRecords(records)
      return
    }
    const s = search.toLowerCase()
    setFilteredRecords(
      records.filter((r) => {
        const m = r.master || r
        const d = r.details || r.Details || []
        return (
          m.admissionno?.toLowerCase().includes(s) ||
          m.status?.toLowerCase().includes(s)      ||
          d.some(
            (det) =>
              det.certificatename?.toLowerCase().includes(s) ||
              det.narration?.toLowerCase().includes(s)
          )
        )
      })
    )
  }, [search, records])

  /* ================= FLATTEN + DUPLICATE SUPPRESSION ================= */
  const processedData = useMemo(() => {
    const flattened = []

    filteredRecords.forEach((record) => {
      const master  = record.master  || record
      const details = record.details || record.Details || []

      if (!details.length) {
        // Master with no details — show one row
        flattened.push({
          ...record,
          _masterId:    master.certificaterecordid,
          _isFirst:     true,
          _isGroupLast: true,
          _detail:      null,
        })
        return
      }

      details.forEach((det, idx) => {
        flattened.push({
          ...record,
          _masterId:    master.certificaterecordid,
          _isFirst:     idx === 0,
          _isGroupLast: idx === details.length - 1,
          _detail:      det,
        })
      })
    })

    return flattened.map((row, idx) => ({ ...row, slNo: idx + 1 }))
  }, [filteredRecords])

  /* ================= HANDLERS ================= */
  const handleAdd = () => {
    navigate('/student-certificate-record/new', { state: { menus } })
  }

  const handleEdit = (row) => {
  const id = row.master?.certificaterecordid || row.id || row.Id
  const originalRecord = records.find(
    (r) => (r.master?.certificaterecordid || r.id || r.Id) === id
  )
  navigate(`/student-certificate-record/edit/${id}`, {
    state: { recordData: originalRecord, menus },
  })
}

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this certificate record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.master?.certificaterecordid || row.id || row.Id
await axiosInstance.get(`/student-certificate-record/delete/${id}`)
      showToast.success('Certificate record deleted successfully')
      setRecords((prev) =>
        prev.filter(
          (r) => (r.master?.certificaterecordid || r.id || r.Id) !== id
        )
      )
    } catch (err) {
      console.error('Delete ERROR:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete record')
    } finally {
      setLoading(false)
    }
  }

  /* ================= HELPERS ================= */
  const formatDate = (raw) => {
    if (!raw) return '-'
    return new Date(raw)
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      .replace(/ /g, '-')
  }

  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      key: 'slNo',
      label: 'Sl No',
      align: 'center',
      width: '70px',
      render: (value) => value,
    },
    {
      key: 'master',
      label: 'Adm No',
      align: 'left',
      width: '150px',
      // ✅ Duplicate suppression — show only on first row of each group
      render: (v, row) =>
        row._isFirst
          ? (v?.admissionno || v?.AdmissionNo || '-')
          : '',
    },
    {
      key: '_detail',
      label: 'Certificate',
      align: 'left',
      width: '200px',
      render: (det) =>
        det ? (
          <span className="inline-block px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-xs border border-indigo-100">
            {det.certificatename || det.CertificateName || '-'}
          </span>
        ) : '-',
    },
    {
      key: '_detail',
      label: 'Receiving Date',
      align: 'center',
      width: '140px',
      render: (det) => (
        <span className="text-xs text-gray-700">
          {formatDate(det?.receivingdate || det?.Receivingdate)}
        </span>
      ),
    },
    {
      key: '_detail',
      label: 'Return Date',
      align: 'center',
      width: '140px',
      render: (det) => (
        <span className="text-xs text-gray-700">
          {formatDate(det?.returndate || det?.Returndate || det?.ReturnDate)}
        </span>
      ),
    },
    {
      key: '_detail',
      label: 'Narration',
      align: 'left',
      width: '200px',
      render: (det) => (
        <span className="text-xs text-gray-600">
          {det?.narration || det?.Narration || '-'}
        </span>
      ),
    },
  ]

  /* ================= ACTIONS (only on first row of group) ================= */
 const actions = [
  ...(canEdit ? [{
    label: <FaEdit size={16} />,
    className: 'text-yellow-600 hover:text-yellow-800',
    title: 'Edit',
    onClick: handleEdit,
  }] : []),
  ...(canDelete ? [{
    label: <FaTrash size={16} />,
    className: 'text-red-600 hover:text-red-800',
    title: 'Delete',
    onClick: handleDelete,
  }] : []),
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
    <div>
      <Navbar
        menus={menus}
        pageTitle="Students"
        subTitle="Student Certificate Records"
        actionButtons={[
          ...(canAdd ? [{
            label: 'New Record',
            onClick: handleAdd,
            variant: 'primary',
            icon: (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            ),
          }] : []),
          {
            label: 'Refresh',
            onClick: fetchRecords,
            disabled: loading,
            variant: 'outline',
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
          label="Search by Adm No, Status, or Certificate Name"
          placeholder="Type to search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md"
        />
      </div>

      <ContentTable
        columns={columns}
        data={processedData}
        loading={loading}
        maxHeight="70vh"
        emptyMessage="No certificate records found"
        actions={actions} 
      />
    </div>
  )
}

export default StudentCertificateRecordList