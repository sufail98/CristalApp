// src/components/pages/Master/Employee/Employee.jsx
import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import ContentTable from '../../Common/LayOut/ContentTable'
import Navbar from '../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../utils/axiosConfig'
import { showToast } from '../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../utils/menuData'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'
import { useDispatch, useSelector } from "react-redux";

// Constants
const BRANCH_ID = 1

const Employees = () => {
  // Data State
  const [employees, setEmployees] = useState([])
  const [designations, setDesignations] = useState([])
  const [employeeCategories, setEmployeeCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

    const userId = useSelector((state) => state.auth.userData?.id);
    const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

  // Filter State
  const [filters, setFilters] = useState({
    designationId: '',
    categoryId: '',
    status: '',
  })

  // Use constants instead of Redux
  const selectedBranchId = BRANCH_ID

  // Permission flags
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('employee')

  const navigate = useNavigate()
  const { t } = useTranslation()

  // Menu Configuration
  const masterApp = apps.find((app) => app.url === '/Master' || app.url === '/master')
  const menus = masterApp?.menus || []

  /* ================= API CALLS ================= */

  const fetchEmployees = async () => {
    if (!selectedBranchId) return
    try {
      setLoading(true)
      const res = await axiosInstance.post('/employees', {
                  branchId: branchId,
                  userId: null,
                })

      const data = res?.data || []
      setEmployees(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch Employee ERROR:', err?.response?.data || err)
      showToast.error(t('menus.employees.toast.fetchError') || 'Failed to fetch employees')
    } finally {
      setLoading(false)
    }
  }

  const fetchDesignations = async () => {
    try {
      const res = await axiosInstance.post('/designations', {
            branchId: branchId,
            userId: null,
          })
      const data = res?.data?.data || res?.data || []
      setDesignations(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch Designations ERROR:', err?.response?.data || err)
    }
  }

  const fetchEmployeeCategories = async () => {
    try {
      const res = await axiosInstance.post('/employeecategories', {
            branchId: branchId,
            userId: null,
          })
      const data = res?.data?.data || res?.data || []
      setEmployeeCategories(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Fetch Employee Categories ERROR:', err?.response?.data || err)
    }
  }

  useEffect(() => {
    if (selectedBranchId) {
      fetchEmployees()
      fetchDesignations()
      fetchEmployeeCategories()
    }
  }, [selectedBranchId])

  /* ================= KEYBOARD SHORTCUTS ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+C - Create New
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        const selectedText = window.getSelection()?.toString()
        if (selectedText && selectedText.length > 0) return

        const activeElement = document.activeElement
        const isInputField = activeElement?.tagName === 'INPUT' || activeElement?.tagName === 'TEXTAREA'

        if (isInputField) {
          const { selectionStart, selectionEnd } = activeElement
          if (selectionStart !== selectionEnd) return
        }

        e.preventDefault()
        e.stopPropagation()

        if (!canAdd) return
        handleAdd()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [canAdd])

  /* ================= HANDLERS ================= */

  const handleAdd = () => {
    navigate('/employees/new')
  }

  const handleEdit = (row) => {
    const empId = row.id || row.EmployeeId || row.employeeId
    navigate(`/employees/edit/${empId}`, {
      state: { employeeData: row },
    })
  }

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title') || 'Are you sure?',
      text: t('menus.employees.confirm.delete') || 'Delete this Employee?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete') || 'Delete',
      cancelButtonText: t('common.actions.cancel') || 'Cancel',
      confirmButtonColor: '#d33',
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const employeeId = row.id || row.EmployeeId || row.employeeId

      if (!employeeId) {
        showToast.error(t('menus.employees.toast.idNotFound') || 'Employee ID not found')
        return
      }

      await axiosInstance.get(`/delete-employee/${employeeId}`)
      showToast.success(t('menus.employees.toast.deleted') || 'Deleted Successfully')
      await fetchEmployees()
    } catch (err) {
      console.error('Delete ERROR:', err?.response?.data || err)
      const errorMessage = err.response?.data?.message
      const finalMessage = errorMessage?.toLowerCase().includes('foreign key violation')
        ? t('common.errors.foreignKey') || 'Cannot delete: This record is linked to other data'
        : errorMessage || t('menus.employees.toast.error') || 'Delete failed'
      showToast.error(finalMessage)
    } finally {
      setLoading(false)
    }
  }

  /* ================= FILTER HANDLERS ================= */

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }))
  }

  const handleReset = () => {
    setFilters({ designationId: '', categoryId: '', status: '' })
  }

  /* ================= HELPER FUNCTIONS ================= */

  const getDesignationName = (employee) => {
    if (employee.designationName) return employee.designationName
    if (employee.Designation && typeof employee.Designation === 'string' && isNaN(employee.Designation)) {
      return employee.Designation
    }

    const id = employee.designationId || employee.DesignationId
    if (!id) return '-'
    
    const found = designations.find(
      (d) => String(d.designationId || d.DesignationId || d.id) === String(id)
    )
    return found ? found.designationName || found.Designation || found.name || '-' : '-'
  }

  const getCategoryName = (employee) => {
    const id = employee.EmployeeCategoryId || employee.employeeCategoryId
    if (!id) return '-'
    
    const found = employeeCategories.find(
      (c) => String(c.EmployeeCategoryId || c.id) === String(id)
    )
    return found ? found.EmployeeCategory || found.name || '-' : '-'
  }

  /* ================= SEARCH & FILTER ================= */

  const filteredEmployees = useMemo(() => {
    return employees
      .filter((item) => {
        // Search filter
        if (search) {
          const searchLower = search.toLowerCase()
          const matchesSearch =
            item.employeeName?.toLowerCase().includes(searchLower) ||
            item.employeeCode?.toLowerCase().includes(searchLower) ||
            item.mobileNo?.toLowerCase().includes(searchLower) ||
            item.email?.toLowerCase().includes(searchLower) ||
            getDesignationName(item).toLowerCase().includes(searchLower)
          if (!matchesSearch) return false
        }

        // Designation filter
        if (filters.designationId) {
          const itemDesId = item.designationId || item.DesignationId
          if (String(itemDesId) !== String(filters.designationId)) return false
        }

        // Category filter
        if (filters.categoryId) {
          const itemCatId = item.EmployeeCategoryId || item.employeeCategoryId
          if (String(itemCatId) !== String(filters.categoryId)) return false
        }

        // Status filter
        if (filters.status !== '') {
          const isActive = item.active === true || item.active === 1 || item.active === 'true'
          if (filters.status === 'active' && !isActive) return false
          if (filters.status === 'inactive' && isActive) return false
        }

        return true
      })
      .map((item, index) => ({
        ...item,
        SNo: index + 1,
        designationLabel: getDesignationName(item),
        categoryLabel: getCategoryName(item),
        statusLabel: (item.active === true || item.active === 1) ? 'Active' : 'Inactive',
      }))
  }, [employees, search, filters, designations, employeeCategories])

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo') || 'Sl No', width: '80px' },
    { key: 'employeeCode', label: t('menus.employees.table.code') || 'Staff Code', width: '100px' },
    { key: 'employeeName', label: t('menus.employees.table.name') || 'Staff Name', width: '150px' },
    { key: 'designationLabel', label: t('menus.employees.table.designation') || 'Designation', width: '120px' },
    { key: 'categoryLabel', label: t('menus.employees.table.category') || 'Category', width: '100px' },
    { key: 'mobileNo', label: t('menus.employees.table.mobile') || 'Mobile No', width: '120px' },
    { key: 'email', label: t('menus.employees.table.email') || 'Email', width: '180px' },
    { key: 'statusLabel', label: t('menus.employees.table.status') || 'Status', width: '80px' },
  ]

  const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: handleEdit,
      title: 'Edit',
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
      title: 'Delete',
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
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.employees') || 'Master'}
        subTitle={t('menus.employees.title') || 'Staff'}
        actionButtons={canAdd ? [{
          label: `${t('common.actions.new') || 'New'} (Ctrl+C)`,
          onClick: handleAdd,
        }] : []}
        search={{
          placeholder: t('common.search') || 'Search...',
          value: search,
          onChange: setSearch,
        }}
      />

      {/* Filter Section */}
      <div className="p-4 bg-white m-1 rounded shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Designation Filter */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('menus.employees.filter.designation') || 'Designation'}
            </label>
            <select
              className="border border-gray-300 p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.designationId}
              onChange={(e) => handleFilterChange('designationId', e.target.value)}
              disabled={loading}
            >
              <option value="">{t('menus.employees.filter.allDesignations') || 'All Designations'}</option>
              {designations.map((d) => (
                <option key={d.designationId || d.DesignationId || d.id} value={d.designationId || d.DesignationId || d.id}>
                  {d.designationName || d.Designation || d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('menus.employees.filter.category') || 'Category'}
            </label>
            <select
              className="border border-gray-300 p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.categoryId}
              onChange={(e) => handleFilterChange('categoryId', e.target.value)}
              disabled={loading}
            >
              <option value="">{t('menus.employees.filter.allCategories') || 'All Categories'}</option>
              {employeeCategories.map((c) => (
                <option key={c.EmployeeCategoryId || c.id} value={c.EmployeeCategoryId || c.id}>
                  {c.EmployeeCategory || c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex flex-col">
            <label className="text-sm font-medium text-gray-700 mb-1">
              {t('menus.employees.filter.status') || 'Status'}
            </label>
            <select
              className="border border-gray-300 p-2 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              disabled={loading}
            >
              <option value="">{t('menus.employees.filter.allStatus') || 'All Status'}</option>
              <option value="active">{t('menus.employees.filter.active') || 'Active'}</option>
              <option value="inactive">{t('menus.employees.filter.inactive') || 'Inactive'}</option>
            </select>
          </div>

          {/* Reset Button */}
          <div className="flex items-end">
            <button
              onClick={handleReset}
              disabled={loading}
              className="w-full bg-gray-500 text-white py-2 px-4 rounded hover:bg-gray-600 disabled:bg-gray-400 font-medium text-sm"
            >
              {t('common.reset') || 'Reset'}
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="space-y-0">
        <ContentTable
          columns={columns}
          data={filteredEmployees}
          actions={actions}
          loading={loading}
          emptyMessage={t('menus.employees.empty') || 'No employees found'}
        />
      </div>
    </>
  )
}

export default Employees