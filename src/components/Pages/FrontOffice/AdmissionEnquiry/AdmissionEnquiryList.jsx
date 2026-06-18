// src/components/Pages/FrontOffice/AdmissionEnquiryList.jsx
import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import { useSelector } from 'react-redux'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

const AdmissionEnquiryList = () => {
  const [enquiries, setEnquiries]           = useState([])
  const [filteredEnquiries, setFiltered]    = useState([])
  const [loading, setLoading]               = useState(false)
  const [search, setSearch]                 = useState('')
  const location = useLocation()

  const navigate = useNavigate()
  const selectedBranchId =
  useSelector((state) => state.auth?.userData?.branchId) || 1
  const userId = useSelector((state) => state.auth?.userData?.id)

  const frontOfficeApp = apps.find(
    (app) => app.url === '/front-office' || app.url === '/frontoffice'
  )
  const menus = frontOfficeApp?.menus || []

  const {
  canAdd, canEdit, canDelete, canView,
  message, loading: permLoading, fetched: permFetched
} = usePermission('admissionEnquiry')

  /* ================= FETCH ================= */

  const fetchEnquiries = async () => {
    try {
      setLoading(true)
    const res = await axiosInstance.post(`/get-all-admissionenquiry`, {
  branchId: Number(selectedBranchId),
  userId: Number(userId),
})
      let data = res?.data?.data || res?.data || []
      if (!Array.isArray(data)) data = []
      setEnquiries(data)
      setFiltered(data)
    } catch (err) {
      console.error('Fetch Enquiries ERROR:', err)
      showToast.error('Failed to fetch admission enquiry records')
      setEnquiries([])
      setFiltered([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
  fetchEnquiries()
}, [location.key]) 

  /* ================= SEARCH ================= */

  useEffect(() => {
    if (!search) {
      setFiltered(enquiries)
    } else {
      const q = search.toLowerCase()
      setFiltered(
        enquiries.filter(
          (e) =>
            e.Name?.toLowerCase().includes(q) ||
            e.FatherName?.toLowerCase().includes(q) ||
            e.PhoneNo?.includes(search) ||
            e.MobileNo?.includes(search) ||
            e.RegistrationNo?.toLowerCase().includes(q) ||
            e.AccYear?.toLowerCase().includes(q)
        )
      )
    }
  }, [search, enquiries])

  /* ================= HANDLERS ================= */

  const handleAdd = () => {
    navigate('/admission-enquiry/new', { state: { menus } })
  }

 // handleEdit — line ~75
const handleEdit = (row) => {
  const id = row.EnquiryId  // ✅ confirmed correct
  navigate(`/admission-enquiry/edit/${id}`, {
    state: { enquiryData: row, menus },
  })
}

// handleDelete — line ~95
const handleDelete = async (row) => {
  const id = row.EnquiryId  // ✅ confirmed correct from your log
  
  const result = await Swal.fire({
    title: 'Are you sure?',
    text: 'Delete this admission enquiry record?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Delete',
    cancelButtonText: 'Cancel',
    confirmButtonColor: '#d33',
  })
  if (!result.isConfirmed) return

  try {
    setLoading(true)
    await axiosInstance.get(`/delete-admissionenquiry/${id}`)  // ✅ GET, not DELETE
    showToast.success('Admission enquiry deleted successfully')
    setEnquiries((prev) => {
      const updated = prev.filter((e) => e.EnquiryId !== id)
      const q = search.toLowerCase()
      setFiltered(
        !search
          ? updated
          : updated.filter(
              (e) =>
                e.Name?.toLowerCase().includes(q) ||
                e.FatherName?.toLowerCase().includes(q) ||
                e.PhoneNo?.includes(search) ||
                e.MobileNo?.includes(search) ||
                e.RegistrationNo?.toLowerCase().includes(q) ||
                e.AccYear?.toLowerCase().includes(q)
            )
      )
      return updated
    })
  } catch (err) {
    console.error('Delete ERROR:', err)
    showToast.error(err?.response?.data?.message || 'Failed to delete record')
  } finally {
    setLoading(false)
  }
}

  /* ================= DATE FORMATTER ================= */

  const formatDate = (value) => {
    if (!value) return '-'
    try {
      return new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).replace(/ /g, '-')
    } catch {
      return '-'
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
  /* ================= COLUMNS ================= */

  const columns = [
    { key: 'SNo',            label: 'Sl No',          width: '70px' },
    { key: 'AccYear',        label: 'Acc Year',        align: 'left',   width: '120px' },
    { key: 'RegistrationNo', label: 'Reg No',          align: 'left',   width: '130px' },
    { key: 'Name',           label: 'Student Name',    align: 'left',   width: '180px' },
    { key: 'Standard',           label: 'Standard Name',    align: 'left',   width: '180px' },
    { key: 'FatherName',     label: "Father's Name",   align: 'left',   width: '160px' },
    { key: 'PhoneNo',        label: 'Phone',           align: 'left',   width: '130px' },
    { key: 'MobileNo',       label: 'Mobile',          align: 'left',   width: '130px' },
    {
      key: 'Edate',
      label: 'Enquiry Date',
      align: 'center',
      width: '140px',
      render: (value) => formatDate(value),
    },
    {
      key: 'DOB',
      label: 'DOB',
      align: 'center',
      width: '120px',
      render: (value) => formatDate(value),
    },
    {
      key: 'Lastdate',
      label: 'Last Date',
      align: 'center',
      width: '130px',
      render: (value) => formatDate(value),
    },
    {
      key: 'Tentativedate',
      label: 'Tentative Date',
      align: 'center',
      width: '140px',
      render: (value) => formatDate(value),
    },
    {
      key: 'JoinedStatus',
      label: 'Joined',
      align: 'center',
      width: '90px',
      render: (value) =>
        value ? (
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
            Yes
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
            No
          </span>
        ),
    },
  ]

  const actions = [
  ...(canEdit ? [{
    label: 'Edit',
    icon: <FaEdit className="w-4 h-4" />,
    className: 'text-yellow-600 hover:text-yellow-800',
    onClick: handleEdit,
    variant: 'outline',
  }] : []),
  ...(canDelete ? [{
    label: 'Delete',
    icon: <FaTrash className="w-4 h-4" />,
    className: 'text-red-600 hover:text-red-800',
    onClick: handleDelete,
    variant: 'outline',
    danger: true,
  }] : []),
]

  /* ================= RENDER ================= */

  return (
    <div>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle="Admission Enquiry"
        actionButtons={[
  ...(canAdd ? [{
    label: 'New Enquiry',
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
    onClick: fetchEnquiries,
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

      <div className="bg-white rounded-lg px-4 py-3 mb-3">
        <TextInput
          label="Search by Name, Father's Name, Phone, Mobile, Reg No, or Year"
          placeholder="Type to search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md"
        />
      </div>

      <ContentTable
        columns={columns}
        data={filteredEnquiries}
        loading={loading}
        maxHeight="70vh"
        emptyMessage="No admission enquiry records found"
        actions={actions}
      />
    </div>
  )
}

export default AdmissionEnquiryList