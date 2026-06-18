import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import CurrencyConversionFormModal from './CurrencyConversionFormModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1

const CurrencyConversion = () => {
  const [conversions, setConversions] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()
  const settingsApp = apps.find((app) => app.url === '/settings')
  const menus = settingsApp?.menus || []
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('currencyconvertion')

  /* ================= FETCH ================= */

  const fetchConversions = useCallback(async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.get('/currency-conversions')
      setConversions(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch currency conversions failed:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchConversions()
  }, [fetchConversions])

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
      text: t('currencyConversionPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      await axiosInstance.get(
        `/delete-currency-conversion/${row.currencyConversionId || row.id}`
      )
      showToast.success(t('currencyConversionPage.toast.deleted'))
      await fetchConversions()
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error(t('currencyConversionPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredConversions = conversions
    .map((item) => ({
      ...item,
      date: item.date ? item.date.toString().split(' ')[0].split('T')[0] : '',
      rate: item.rate != null ? parseFloat(item.rate) : '',
    }))
    .filter(
      (item) =>
        item.currencyName?.toLowerCase().includes(search.toLowerCase()) ||
        item.date?.toLowerCase().includes(search.toLowerCase()) ||
        String(item.rate ?? '').includes(search)
    )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '80px',
    },
    { key: 'currencyName', label: t('currencyConversionPage.table.currency') },
    { key: 'date', label: t('currencyConversionPage.table.date') },
    { key: 'rate', label: t('currencyConversionPage.table.rate') },
    { key: 'narration', label: t('currencyConversionPage.table.narration') },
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
        pageTitle={t('apps.settings')}
        subTitle={t('currencyConversionPage.title')}
        actionButtons={canAdd ? [
  { label: t('common.actions.new'), onClick: openAddModal },
] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredConversions}
          actions={actions}
          loading={loading}
          emptyMessage={t('currencyConversionPage.empty')}
        />
      </div>

      <CurrencyConversionFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        onClose={closeModal}
        onSuccess={fetchConversions}
      />
    </>
  )
}

export default CurrencyConversion