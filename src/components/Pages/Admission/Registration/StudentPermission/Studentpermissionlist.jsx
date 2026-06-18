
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

const StudentPermissionList = () => {
  const [permissions, setPermissions]           = useState([])
  const [filteredPermissions, setFilteredPermissions] = useState([])
  const [loading, setLoading]                   = useState(false)
  const [search, setSearch]                     = useState('')

  const navigate = useNavigate()

  const selectedBranchId =
    useSelector((state) => state.auth?.userData?.branchId) || BRANCH_ID
    const userId = useSelector((state) => state.auth?.userData?.id)

  const studentsApp = apps.find((app) => app.url === 'students/dashboard')
const menus = studentsApp?.menus || []

const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('studentpermission')

  /* ================= FETCH ================= */

 const fetchPermissions = async () => {
  try {
    setLoading(true)
    const res = await axiosInstance.post(`/student-permission/branch`, {
      branchId: selectedBranchId,
      userId: null,
    })
    let data = res?.data?.data || res?.data || []
    if (!Array.isArray(data)) data = []
    setPermissions(data)
    setFilteredPermissions(data)
  } catch (err) {
    console.error('Fetch Permissions ERROR:', err)
    showToast.error('Failed to fetch student permission records')
    setPermissions([])
    setFilteredPermissions([])
  } finally {
    setLoading(false)
  }
}

  useEffect(() => {
    fetchPermissions()
  }, [])

  /* ================= SEARCH ================= */

  useEffect(() => {
    if (!search) {
      setFilteredPermissions(permissions)
    } else {
      const s = search.toLowerCase()
      setFilteredPermissions(
        permissions.filter(
          (p) =>
            p.admno?.toLowerCase().includes(s)           ||
            p.permissiontype?.toLowerCase().includes(s)  ||
            p.reason?.toLowerCase().includes(s)          ||
            p.mobileno?.includes(search)                 ||
            p.collectedby?.toLowerCase().includes(s)
        )
      )
    }
  }, [search, permissions])

  /* ================= HANDLERS ================= */

  const handleAdd = () => {
    navigate('/student-permission/new', { state: { menus } })
  }

  const handleEdit = (row) => {
    const id = row.id || row.permissionId || row.PermissionId
    navigate(`/student-permission/edit/${id}`, {
      state: { permissionData: row, menus },
    })
  }

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this permission record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.id || row.permissionId || row.PermissionId
      await axiosInstance.post(`/student-permission/delete/${id}`, {
  userId: null,
})
      showToast.success('Permission record deleted successfully')
      setPermissions((prev) =>
        prev.filter((p) => (p.id || p.permissionId || p.PermissionId) !== id)
      )
    } catch (err) {
      console.error('Delete ERROR:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete record')
    } finally {
      setLoading(false)
    }
  }

  /* ================= BADGE HELPER ================= */

  const permissionTypeBadge = (value) => {
    if (!value) return '-'
    const colorMap = {
      'Early going':  'bg-orange-100 text-orange-700',
      'Late Comming':    'bg-red-100 text-red-700',
      'OTHER':            'bg-gray-100 text-gray-600',
    }
    const cls = colorMap[value] || 'bg-gray-100 text-gray-600'
    return (
      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
        {value}
      </span>
    )
  }

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    { key: 'SNo',            label: 'Sl No',          width: '70px' },
    { key: 'admno',          label: 'Adm No',         align: 'left',   width: '110px' },
    { key: 'accyear',        label: 'Acc Year',       align: 'left',   width: '110px' },
    {
      key: 'permissiontype',
      label: 'Permission Type',
      align: 'center',
      width: '160px',
      render: (value) => permissionTypeBadge(value),
    },
    {
      key: 'permissiondate',
      label: 'Date',
      align: 'center',
      width: '120px',
      render: (value) => {
        if (!value) return '-'
        const d = new Date(value)
        return d.toLocaleDateString('en-GB', {
          day: '2-digit', month: 'short', year: 'numeric',
        }).replace(/ /g, '-')
      },
    },
    { key: 'narration',        label: 'Narration',       align: 'left',   width: '110px' },
    { key: 'permissiontime', label: 'Permission Time', align: 'center', width: '130px' },
    { key: 'issuedtime',     label: 'Issued Time',     align: 'center', width: '120px',
      render: (v) => v || '-' },
    { key: 'reason',         label: 'Reason',          align: 'left',   width: '160px' },
    { key: 'collectedby',    label: 'Collected By',    align: 'left',   width: '140px',
      render: (v) => v || '-' },
    { key: 'relation',       label: 'Relation',        align: 'left',   width: '110px',
      render: (v) => v || '-' },
    { key: 'mobileno',       label: 'Mobile No',       align: 'left',   width: '130px' },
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
        subTitle="Student Permission"
actionButtons={[
          ...(canAdd ? [{
            label: 'New Permission',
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
            onClick: fetchPermissions,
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
          label="Search by Adm No, Permission Type, Reason, or Mobile"
          placeholder="Type to search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md"
        />
      </div>

      <ContentTable
        columns={columns}
        data={filteredPermissions}
        loading={loading}
        maxHeight="70vh"
        emptyMessage="No student permission records found"
        actions={actions}
      />
    </div>
  )
}

export default StudentPermissionList