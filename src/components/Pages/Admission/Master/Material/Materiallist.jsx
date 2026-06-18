import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash, FaStar, FaRegStar, FaLink, FaFile } from 'react-icons/fa'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { apps } from '../../../../../utils/menuData'
import MaterialFilter from './Materialfilter'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const MaterialList = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const userId = useSelector((state) => state.auth.userData?.id)

  const app = apps.find((app) => app.url === '/academics')
  const menus = app?.menus || []

  const [materials, setMaterials] = useState([])
  const [loading, setLoading] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message,
        loading: permLoading, fetched: permFetched } = usePermission('material')  
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({
    accYear: '',
    standardId: '',
    divisionId: '',
  })

  /* ================= API ================= */

  const fetchMaterials = async () => {
  try {
    setLoading(true)
     const res = await axiosInstance.post('/get-all-materials', {   // ✅ POST, no BRANCH_ID in path
      branchId: BRANCH_ID,
      userId: String(userId || '1'),
    })
    const rawData = res.data?.data || res.data || []
    
    // ✅ FIX: Map to ensure 'id' exists
    setMaterials(
      rawData.map((item) => ({
        ...item,
        id: item.materialId || item.MaterialId || item.id, // ✅ Check all possible ID fields
      }))
    )
    
    console.log('[fetchMaterials] First item:', rawData[0]) // Debug
  } catch (err) {
    console.error('Fetch materials failed:', err)
    showToast.error('Failed to load materials')
  } finally {
    setLoading(false)
  }
}

  useEffect(() => {
    fetchMaterials()
  }, [])

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'Delete this material?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
      cancelButtonText: 'Cancel',
    })
    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-material/${row.id}`, {
  params: { userId },
})
      showToast.success('Deleted successfully')
      await fetchMaterials()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error('Delete failed')
    } finally {
      setLoading(false)
    }
  }

  /* ================= FILTER ================= */

  const filteredMaterials = materials.filter((item) => {
    const matchesSearch =
      item.documentName?.toLowerCase().includes(search.toLowerCase()) ||
      item.notes?.toLowerCase().includes(search.toLowerCase()) ||
      item.Material?.toLowerCase().includes(search.toLowerCase())

    const matchesAccYear = filters.accYear
      ? String(item.AccYear) === String(filters.accYear)
      : true

    const matchesStandard = filters.standardId
      ? String(item.StandardId) === String(filters.standardId)
      : true

    const matchesDivision = filters.divisionId
      ? String(item.DivisionId) === String(filters.divisionId)
      : true

    return matchesSearch && matchesAccYear && matchesStandard && matchesDivision
  })

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const handleClearFilters = () => {
    setFilters({ accYear: '', standardId: '', divisionId: '' })
  }

  /* ================= COLUMNS ================= */

  const columns = [
    { key: 'SNo', label: 'Sl No', width: '80px' },
    {
      key: 'Material',
      label: 'Study Material',
      width: '100px',
    },
    { key: 'documentName', label: 'Document Name' },
    { key: 'Standard', label: 'Class', width: '100px' },
    { key: 'Division', label: 'Division', width: '100px' },
    { key: 'employeeName', label: 'Staff Name', width: '150px' },
    { key: 'SubjectName', label: 'Subject' },
    { key: 'notes', label: 'Notes' },
    {
      key: 'link',
      label: 'Link',
      width: '80px',
    },
  ]

  const defaultVisibleColumns = [
    'SNo',
    'Material',
    'documentName',
    'Standard',
    'Division',
    'Subject',
  ]

  /* ================= ACTIONS ================= */

  const actions = [
    {
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: (row) => navigate(`/admission/master/material/edit/${row.id}`),
    },
    {
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
    },
  ]

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle="Students"
        subTitle="Study Materials"
        actionButtons={[
          {
            label: 'New',
            onClick: () => navigate('/admission/master/material/add'),
          },
        ]}
        search={{
          placeholder: 'Search',
          value: search,
          onChange: setSearch,
        }}
      />

      <MaterialFilter
        filters={filters}
        onFilterChange={handleFilterChange}
        onClearFilters={handleClearFilters}
      />

      <ContentTable
        columns={columns}
        data={filteredMaterials}
        actions={actions}
        loading={loading}
        defaultVisibleColumns={defaultVisibleColumns}
        emptyMessage="No mstudy aterials found"
      />
    </>
  )
}

export default MaterialList