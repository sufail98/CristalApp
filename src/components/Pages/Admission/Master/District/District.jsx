import React, { useEffect, useState, useCallback } from 'react'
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
import DistrictFormModal from './DistrictFormModal'
import { useSelector } from 'react-redux'

const BRANCH_ID = 1

const District = () => {
  const [districts, setDistricts] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  /* modal state — only open/close + which row */
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('district')
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const userId = useSelector(
  (state) => state.auth?.userData?.id || 0
)
  const admissionApp = apps.find((app) => app.url === '/admission')
  const menus = admissionApp?.menus || []

  /* ================= FETCH ================= */

  const fetchDistricts = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/Districts', {
  branchId: Number(BRANCH_ID),
  userId: null,
})

      setDistricts(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch districts failed:', err)
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchDistricts()
  }, [fetchDistricts])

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

  /* ================= MODAL OPEN / CLOSE ================= */

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setIsModalOpen(true)
  }

  const openEditModal = (row) => {
    setMode('edit')
    setSelectedRow(row)
    setIsModalOpen(true)
  }

  const closeModal = () => setIsModalOpen(false)

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('districtPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(`/delete-district/${row.DistrictId || row.id}`)
      showToast.success(t('districtPage.toast.deleted'))
      await fetchDistricts()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('districtPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredDistricts = districts.filter((item) =>
    item.District?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '60px',
    },
    { key: 'District', label: t('districtPage.table.district') },
  ]

  const actions = [
    ...(canEdit ? [{
      label: <FaEdit size={16} />,
      className: 'text-yellow-600 hover:text-yellow-800',
      onClick: openEditModal,
    }] : []),
    ...(canDelete ? [{
      label: <FaTrash size={16} />,
      className: 'text-red-600 hover:text-red-800',
      onClick: handleDelete,
    }] : []),
  ]

  /* ================= RENDER ================= */

  return (
    <>
      <Navbar
        menus={menus}
        pageTitle={t('apps.admission')}
        subTitle={t('districtPage.title')}
        actionButtons={
          canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []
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
          data={filteredDistricts}
          actions={actions}
          loading={loading}
          emptyMessage={t('districtPage.empty')}
        />
      </div>

      {/* ---- Self-contained modal ---- */}
      <DistrictFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        userId={null}
        onClose={closeModal}
        onSuccess={fetchDistricts}
      />
    </>
  )
}

export default District