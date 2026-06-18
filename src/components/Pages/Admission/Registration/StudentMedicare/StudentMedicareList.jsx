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

const StudentMedicareList = () => {
  const [records, setRecords]                 = useState([])
  const [filteredRecords, setFilteredRecords] = useState([])
  const [loading, setLoading]                 = useState(false)
  const [search, setSearch]                   = useState('')

  const navigate = useNavigate()

  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID

  const studentsApp = apps.find((app) => app.url === 'students/dashboard')
  const menus       = studentsApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('studentmedicare')

  /* ================= FETCH ================= */

  const fetchRecords = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post(`/get-all-studentmedicare`, {
  branchId: selectedBranchId,
  userId: null,
})
      let data   = res?.data?.data || res?.data || []
      if (!Array.isArray(data)) data = []
      setRecords(data)
      setFilteredRecords(data)
    } catch (err) {
      console.error('Fetch Medicare ERROR:', err)
      showToast.error('Failed to fetch student medicare records')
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
            r.Admno?.toLowerCase().includes(s)        ||
            r.admno?.toLowerCase().includes(s)        ||
            r.Doctor?.toLowerCase().includes(s)       ||
            r.doctor?.toLowerCase().includes(s)       ||
            r.Hospital?.toLowerCase().includes(s)     ||
            r.hospital?.toLowerCase().includes(s)     ||
            r.Medicine?.toLowerCase().includes(s)     ||
            r.medicine?.toLowerCase().includes(s)     ||
            r.Prescription?.toLowerCase().includes(s) ||
            r.prescription?.toLowerCase().includes(s)
        )
      )
    }
  }, [search, records])

  /* ================= HANDLERS ================= */

  const handleAdd = () => {
    navigate('/student-medicare/new', { state: { menus } })
  }

  const handleEdit = (row) => {
    const id = row.MId || row.id || row.medicareId || row.MedicareId  // ← MId first
    navigate(`/student-medicare/edit/${id}`, {
      state: { medicareData: row, menus },
    })
  }

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this medicare record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.MId || row.id || row.medicareId || row.MedicareId  // ← MId first
      await axiosInstance.post(`/delete-studentmedicare/${id}`, {
  userId: null,
})
      showToast.success('Medicare record deleted successfully')
      setRecords((prev) =>
        prev.filter((r) => (r.MId || r.id || r.medicareId || r.MedicareId) !== id)
      )
    } catch (err) {
      console.error('Delete ERROR:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete record')
    } finally {
      setLoading(false)
    }
  }

  /* ================= CURRENCY HELPER ================= */

  const currencyCell = (value) => {
    if (value == null || value === '') return '-'
    return `₹ ${Number(value).toLocaleString('en-IN')}`
  }

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    { key: 'SNo',            label: 'Sl No',          width: '80px' },
    {
      key: 'Admno',
      label: 'Adm No',
      align: 'left',
      width: '110px',
      render: (_, row) => row.Admno ?? row.admno ?? '-',
    },
    {
      key: 'AccYear',
      label: 'Acc Year',
      align: 'left',
      width: '130px',
      render: (v, row) => v || row.accyear || '-',
    },
    {
      key: 'Date',
      label: 'Date',
      align: 'center',
      width: '140px',
      render: (v, row) => {
        const raw = v || row.date
        if (!raw) return '-'
        const d = new Date(raw)
        return d.toLocaleDateString('en-GB', {
          day: '2-digit', month: 'short', year: 'numeric',
        }).replace(/ /g, '-')
      },
    },
    {
      key: 'Doctor',
      label: 'Doctor',
      align: 'left',
      width: '150px',
      render: (v, row) => v || row.doctor || '-',
    },
    {
      key: 'Hospital',
      label: 'Hospital',
      align: 'left',
      width: '160px',
      render: (v, row) => v || row.hospital || '-',
    },
    {
      key: 'Medicine',
      label: 'Medicine',
      align: 'left',
      width: '140px',
      render: (v, row) => v || row.medicine || '-',
    },
    {
      key: 'Prescription',
      label: 'Prescription',
      align: 'left',
      width: '150px',
      render: (v, row) => v || row.prescription || '-',
    },
    {
      key: 'ConsultationFee',
      label: 'Consultation Fee',
      align: 'right',
      width: '160px',
      render: (v, row) => currencyCell(v ?? row.consultationFee),
    },
    {
      key: 'MedicineAmount',
      label: 'Medicine Amount',
      align: 'right',
      width: '160px',
      render: (v, row) => currencyCell(v ?? row.medicineAmount),
    },
    // {
    //   key: 'Report',
    //   label: 'Report',
    //   align: 'left',
    //   width: '110px',
    //   render: (v, row) => {
    //     const file = v || row.report
    //     if (!file) return '-'
    //     return (
    //       <span className="text-xs text-gray-700 truncate" title={file}>
    //         {file}
    //       </span>
    //     )
    //   },
    // },
  ]

  const actions = [
  ...(canEdit ? [{
    label:     'Edit',
    icon:      <FaEdit className="w-4 h-4" />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick:   handleEdit,
    variant:   'outline',
  }] : []),
  ...(canDelete ? [{
    label:     'Delete',
    icon:      <FaTrash className="w-4 h-4" />,
    className: 'text-red-600 hover:text-red-800',
    onClick:   handleDelete,
    variant:   'outline',
    danger:    true,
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
        subTitle="Student Medicare"
        actionButtons={[
          ...(canAdd ? [{
            label: 'New Medicare',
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
          label="Search by Adm No, Doctor, Hospital, Medicine, or Prescription"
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
        emptyMessage="No student medicare records found"
        actions={actions}
      />
    </div>
  )
}

export default StudentMedicareList