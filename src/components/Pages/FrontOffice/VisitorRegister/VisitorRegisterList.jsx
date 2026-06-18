import React, { useEffect, useState } from 'react'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'

const BRANCH_ID = 1

const VisitorRegisterList = () => {
  const [visitors, setVisitors] = useState([])
  const [filteredVisitors, setFilteredVisitors] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const { canAdd, canEdit, canDelete, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('visitorRegister')

  const navigate = useNavigate()
  const { t } = useTranslation()

  const frontOfficeApp = apps.find((app) => app.url === '/front-office' || app.url === '/frontoffice')
  const menus = frontOfficeApp?.menus || []

  /* ================= FETCH VISITORS ================= */

  const fetchVisitors = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get('/get-all-visitorsregister/null')
      let data = res?.data?.data || res?.data || []
      
      // Ensure data is an array
      if (!Array.isArray(data)) {
        data = []
      }
      
      setVisitors(data)
      setFilteredVisitors(data)
    } catch (err) {
      console.error('Fetch Visitors ERROR:', err)
      showToast.error('Failed to fetch visitor records')
      setVisitors([])
      setFilteredVisitors([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVisitors()
  }, [])

  /* ================= SEARCH & FILTER ================= */

  useEffect(() => {
    if (!search) {
      setFilteredVisitors(visitors)
    } else {
      const filtered = visitors.filter((visitor) => {
        const searchLower = search.toLowerCase()
        return (
          visitor.visitorName?.toLowerCase().includes(searchLower) ||
          visitor.Phone?.includes(search) ||
          visitor.person_to_meet?.toLowerCase().includes(searchLower) ||
          visitor.purpose?.toLowerCase().includes(searchLower)
        )
      })
      setFilteredVisitors(filtered)
    }
  }, [search, visitors])

  /* ================= HANDLERS ================= */

  const handleAdd = () => {
    navigate('/visitor-register/new', {
      state: { menus },
    })
  }

  const handleEdit = (row) => {
    const visitorId = row.VisitorsId || row.id || row.VisitorId || row.visitor_id
    navigate(`/visitor-register/edit/${visitorId}`, {
      state: { 
        visitorData: row,
        menus,
      },
    })
  }

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this visitor record?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const visitorId = row.VisitorsId || row.id || row.VisitorId || row.visitor_id
      await axiosInstance.get(`/delete-visitorsregister/${visitorId}`)
      
      showToast.success('Visitor record deleted successfully')
      setVisitors(visitors.filter(v => (v.VisitorsId || v.id || v.VisitorId || v.visitor_id) !== visitorId))    } catch (err) {
      console.error('Delete ERROR:', err)
      showToast.error(err?.response?.data?.message || 'Failed to delete visitor record')
    } finally {
      setLoading(false)
    }
  }

  /* ================= TABLE COLUMNS ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo') || 'Sl No', width: '80px' },
    { key: 'visitorName', label: 'Visitor Name', align: 'left', width: '180px' },
    { key: 'Address', label: 'Address', align: 'left', width: '200px' },
    { key: 'Phone', label: 'Phone', align: 'left', width: '140px' },
    { key: 'purpose', label: 'Purpose', align: 'left', width: '160px' },
    { key: 'person_to_meet', label: 'Person to Meet', align: 'left', width: '150px' },
    {
  key: 'in_time',
  label: 'In Time',
  align: 'center',
  width: '180px',
  render: (value) => {
    if (!value) return '-'
    const d = new Date(value)
    const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-')
    const h = String(d.getHours()).padStart(2, '0')
    const m = String(d.getMinutes()).padStart(2, '0')
    return `${date} ${h}:${m}`
  },
},
{
  key: 'out_time',
  label: 'Out Time',
  align: 'center',
  width: '140px',
  render: (value) => {
    if (!value) return '-'
    const d = new Date(value)
    const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-')
    const h = String(d.getHours()).padStart(2, '0')
    const m = String(d.getMinutes()).padStart(2, '0')
    return `${date} ${h}:${m}`
  },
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

if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) {
  return <NoAccess message={message.view} />
}

  /* ================= RENDER ================= */

  return (
    <div>
      <Navbar
        menus={menus}
        pageTitle="Front Office"
        subTitle="Visitor Register"
        actionButtons={[
  ...(canAdd ? [{
    label: 'New Visitor',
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
    onClick: fetchVisitors,
    disabled: loading,
    variant: 'outline',
    icon: (
      <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
      </svg>
    ),
  },
]}
      />

      <div className="bg-white rounded-lg px-4 py-3 mb-3">
        <TextInput
          label="Search by Name, Phone, Purpose, or Person to Meet"
          placeholder="Type to search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md"
        />
      </div>

      <ContentTable
        columns={columns}
        data={filteredVisitors}
        loading={loading}
        maxHeight="70vh"
        emptyMessage="No visitor records found"
        actions={actions}
      />
    </div>
  )
}

export default VisitorRegisterList
