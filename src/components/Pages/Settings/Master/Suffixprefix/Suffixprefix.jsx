import React, { useEffect, useState, useCallback } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import SuffixPrefixFormModal from './SuffixPrefixFormModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'
import { useSelector } from 'react-redux'

const VOUCHER_ITEMS = [
  "Advance Payment", "Bank Reconciliation", "Contra Voucher", "Damage Stock",
  "Delivery Note", "Interest Payable", "Interest Receivable", "Journal Voucher",
  "Manufacturing Journal", "Material Receipt", "Payment Voucher", "PDC clearance",
  "PDC Payable", "PDC Receivable", "Physical Stock", "Purchase Invoice",
  "Purchase Order", "Purchase Return", "Proforma Invoice", "Receipt Voucher",
  "Rejection In", "Rejection Out", "Sales Invoice-No Tax", "Sales Invoice",
  "Sales Quotation", "Sales Order", "Sales Return", "Stock Transfer",
  "Vat Journal", "Service Voucher", "Used Stock", "Employee",
  "Additional Cost-Purchase Invoice", "Additional Cost-Purchase Return",
  "Additional Cost-Sales Invoice", "Additional Cost-Sales Return",
  "Purchase Cart", "Purchase Quotation", "Fee Collection"
]

const BRANCH_ID = 1


const SuffixPrefix = () => {
  const userId = useSelector((state) => state.auth.userData?.id ?? null)
  const [suffixPrefixes, setSuffixPrefixes] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [yearId, setYearId] = useState(null)
  const [accYearLabel, setAccYearLabel] = useState('')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()

  const settingsApp = apps.find((app) => app.url === '/settings')
  const menus = settingsApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('suffixprefix')

  /* ================= FETCH YEAR ID FROM API ================= */

  const fetchActiveYear = useCallback(async () => {
    try {
      const res = await axiosInstance.post('/financial-years', {
  params: {
    userId: null,
  },
})
      const years = res.data?.data || res.data || []

      const activeYear = years.find(
        (y) => y.closed === false || y.closed === 0 || y.closed === 'false'
      ) || years[0]

      if (activeYear) {
        setYearId(activeYear.yearId)
        setAccYearLabel(
          activeYear.AccYear ||
          `${activeYear.fromDate?.split('T')[0]} – ${activeYear.toDate?.split('T')[0]}`
        )
      }
    } catch (err) {
      console.error('Fetch financial years failed:', err)
    }
  }, [])

  useEffect(() => {
    fetchActiveYear()
  }, [fetchActiveYear])

  /* ================= FETCH SUFFIX-PREFIX ================= */

  const fetchSuffixPrefixes = useCallback(async () => {
    if (!yearId) return

    try {
      setLoading(true)

      const results = await Promise.all(
        VOUCHER_ITEMS.map((vt) =>
          axiosInstance
            .get('/suffix-prefix-by-voucherType-yearId', {
              params: {
                voucherType: vt,
                yearId,
                branchId: BRANCH_ID,
              },
            })
            .then((r) => r.data?.data || r.data || [])
            .catch(() => [])
        )
      )

      setSuffixPrefixes(results.flat())
    } catch (err) {
      console.error('Fetch suffix-prefix failed:', err)
    } finally {
      setLoading(false)
    }
  }, [yearId])

  useEffect(() => {
    fetchSuffixPrefixes()
  }, [fetchSuffixPrefixes])

  /* ================= MODAL HANDLERS ================= */

  const openAddModal = () => { setMode('add'); setSelectedRow(null); setIsModalOpen(true) }
  const openEditModal = (row) => { setMode('edit'); setSelectedRow(row); setIsModalOpen(true) }
  const closeModal = () => setIsModalOpen(false)

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('suffixPrefixPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })
    if (!result.isConfirmed) return
    try {
      setLoading(true)
      await axiosInstance.get(`/delete-suffix-prefix/${row.suffixPrefixId || row.id}`)
      showToast.success(t('suffixPrefixPage.toast.deleted'))
      await fetchSuffixPrefixes()
    } catch (err) {
      showToast.error(t('suffixPrefixPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredData = suffixPrefixes.filter(
    (item) =>
      item.voucherType?.toLowerCase().includes(search.toLowerCase()) ||
      item.prefix?.toLowerCase().includes(search.toLowerCase()) ||
      item.suffix?.toLowerCase().includes(search.toLowerCase())
  )

  /* ================= TABLE CONFIG ================= */

  const columns = [
    { key: 'SNo', label: t('common.table.slNo'), width: '80px' },
    { key: 'voucherType', label: t('suffixPrefixPage.table.voucherType') },
    { key: 'prefix', label: t('suffixPrefixPage.table.prefix') },
    { key: 'suffix', label: t('suffixPrefixPage.table.suffix') },
    { key: 'startIndex', label: t('suffixPrefixPage.table.startIndex') },
    {
      key: 'addWithZero',
      label: t('suffixPrefixPage.table.addWithZero'),
      render: (val) => (val ? t('common.yes') : t('common.no')),
    },
    { key: 'noOfZero', label: t('suffixPrefixPage.table.noOfZero') },
  ]

  const actions = [
    ...(canEdit ? [{ label: <FaEdit size={16} />, className: 'text-yellow-600 hover:text-yellow-800', onClick: openEditModal }] : []),
    ...(canDelete ? [{ label: <FaTrash size={16} />, className: 'text-red-600 hover:text-red-800', onClick: handleDelete }] : []),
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
        subTitle={t('suffixPrefixPage.title')}
        actionButtons={canAdd ? [{ label: t('common.actions.new'), onClick: openAddModal }] : []}
        search={{ placeholder: t('common.search'), value: search, onChange: setSearch }}
      />

      <div className="">
        <ContentTable
          columns={columns}
          data={filteredData}
          actions={actions}
          loading={loading}
          emptyMessage={t('suffixPrefixPage.empty')}
        />
      </div>

      <SuffixPrefixFormModal
        isOpen={isModalOpen}
        mode={mode}
        editData={selectedRow}
        branchId={BRANCH_ID}
        accYear={yearId}
        accYearLabel={accYearLabel}
        onClose={closeModal}
        onSuccess={fetchSuffixPrefixes}
      />
    </>
  )
}

export default SuffixPrefix