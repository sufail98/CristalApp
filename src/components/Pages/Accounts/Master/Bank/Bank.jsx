// src/components/pages/accounts/masters/Bank/Bank.jsx
import React, { useEffect, useState, useMemo } from 'react'
import ContentTable from '../../../../Common/LayOut/ContentTable'
import Navbar from '../../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import axiosInstance from '../../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../../utils/menuData'
import BankModal from './BankModal'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

const BRANCH_ID = 1
const GROUP_IDS = [5, 6]

const Bank = () => {
  // Data State
  const [banks, setBanks] = useState([])
  const [accountGroups, setAccountGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  // Redux State
  const userId = useSelector((state) => state.auth.userData?.id)
  const selectedBranchId = useSelector((state) => state.auth.userData?.branchId) || BRANCH_ID
  const branches = useSelector((state) => state.auth.branches) || []
  const currentFinancialYear = useSelector((state) => state.auth.currentFinancialYear)
  const currentCurrencyConversion = useSelector((state) => state.auth.currentCurrencyConversion)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)

  const { t } = useTranslation()

  // Menu Configuration
  const accountApp = apps.find((app) => app.url === '/accounts')
  const menus = accountApp?.menus || []

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('bankaccount')

  // Active Branches
  const activeBranches = useMemo(() => {
    return branches?.filter(b => b.activeStatus) || []
  }, [branches])

  /* ================= API CALLS ================= */

  const fetchBanks = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('/bank-account-ledgers', {
        group_ids: GROUP_IDS,
        branchId: selectedBranchId
      })

      if (res.data && !res.data.error) {
        const rawData = res.data.data || res.data || []
        const processedData = rawData.map(item => {
          let openingBalance = ''

          // Process opening balance from branch data
          if (item.branchId && Array.isArray(item.branchId) && item.branchId.length > 0) {
            const matchingBranch = item.branchId.find(
              bd => String(bd.branchId) === String(selectedBranchId)
            )

            if (matchingBranch) {
              const balance = parseFloat(matchingBranch.openingBalance) || 0
              const crDr = matchingBranch.crOrDr || ''
              openingBalance = balance !== 0 ? `${balance.toFixed(2)} ${crDr}` : '0.00'
            } else {
              // Calculate total if no matching branch
              let totalCr = 0
              let totalDr = 0

              item.branchId.forEach(bd => {
                const bal = parseFloat(bd.openingBalance) || 0
                if (bd.crOrDr === 'Cr') {
                  totalCr += bal
                } else {
                  totalDr += bal
                }
              })

              if (totalCr > 0 || totalDr > 0) {
                const net = totalDr - totalCr
                openingBalance = net !== 0
                  ? `${Math.abs(net).toFixed(2)} ${net > 0 ? 'Dr' : 'Cr'}`
                  : '0.00'
              }
            }
          } else if (item.openingBalance !== undefined && item.openingBalance !== null) {
            const balance = parseFloat(item.openingBalance)
            const crDr = item.crOrDr || ''
            openingBalance = !isNaN(balance) && balance !== 0
              ? `${balance.toFixed(2)} ${crDr}`
              : '0.00'
          }

          return { ...item, openingBalance }
        })

        setBanks(processedData)
      }
    } catch (err) {
      console.error('Fetch banks failed:', err)
      showToast.error(t('menus.bankPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  const fetchAccountGroups = async () => {
    try {
      const res = await axiosInstance.post('/bank-customer-supplier-accountgroups', {
        group_ids: GROUP_IDS
      })
      setAccountGroups(res.data?.data || res.data || [])
    } catch (err) {
      console.error('Fetch account groups failed:', err)
    }
  }

  const fetchBankById = async (id) => {
    try {
      const res = await axiosInstance.get(`/get-account-ledger-byId/${id}`)
      return res.data?.data || res.data
    } catch (err) {
      console.error('Fetch bank by ID failed:', err)
      return null
    }
  }

  const generateLedgerCode = async (groupId) => {
    try {
      const res = await axiosInstance.post('/generate-ledger-code', {
        branchId: selectedBranchId,
        groupId: groupId
      })
      return res.data?.data || ''
    } catch (err) {
      console.error('Generate ledger code failed:', err)
      return ''
    }
  }

  useEffect(() => {
    fetchBanks()
    fetchAccountGroups()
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

        if (isModalOpen) return
        openAddModal()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [isModalOpen])

  /* ================= MODAL HANDLERS ================= */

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

  const openViewModal = (row) => {
    setMode('view')
    setSelectedRow(row)
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setSelectedRow(null)
  }

  const handleModalSuccess = () => {
    fetchBanks()
    closeModal()
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    if (row?.default) {
      showToast.error(t('menus.bankPage.toast.defaultCannotDelete') || 'This is marked as default and cannot be deleted')
      return
    }

    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('menus.bankPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.ledgerId || row.id
      await axiosInstance.get(`/delete-account-ledger/${id}`)
      showToast.success(t('menus.bankPage.toast.deleted'))
      await fetchBanks()
    } catch (err) {
      console.error('Delete failed:', err)
      const errorMessage = err.response?.data?.message
      const finalMessage = errorMessage?.toLowerCase().includes('foreign key violation')
        ? t('common.errors.foreignKey') || 'Cannot delete: This record is linked to other data'
        : errorMessage || t('menus.bankPage.toast.error')
      showToast.error(finalMessage)
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredBanks = banks.filter((item) => {
    const searchLower = search.toLowerCase()
    return (
      item.ledgerCode?.toLowerCase().includes(searchLower) ||
      item.ledgerName?.toLowerCase().includes(searchLower) ||
      item.bankname?.toLowerCase().includes(searchLower) ||
      item.bankBranchName?.toLowerCase().includes(searchLower) ||
      item.accountNo?.toLowerCase().includes(searchLower)
    )
  })

  /* ================= TABLE CONFIG ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '60px',
    },
    {
      key: 'ledgerCode',
      label: t('menus.bankPage.table.ledgerCode'),
      width: '120px',
    },
    {
      key: 'ledgerName',
      label: t('menus.bankPage.table.bankName'),
    },
    {
      key: 'bankBranchName',
      label: t('menus.bankPage.table.branchName'),
      width: '150px',
    },
    {
      key: 'openingBalance',
      label: t('menus.bankPage.table.openingBalance'),
      width: '150px',
    },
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
        pageTitle={t('apps.accounts')}
        subTitle={t('menus.bankPage.title')}
actionButtons={canAdd ? [
  {
    label: `${t('common.actions.new')} (Ctrl+C)`,
    onClick: openAddModal,
  },
] : []}
        search={{
          placeholder: t('common.search'),
          value: search,
          onChange: setSearch,
        }}
      />

      <div className="space-y-0">
        <ContentTable
          columns={columns}
          data={filteredBanks}
          actions={actions}
          loading={loading}
          emptyMessage={t('bankPage.empty')}
        />
      </div>

      <BankModal
        isOpen={isModalOpen}
        mode={mode}
        selectedRow={selectedRow}
        accountGroups={accountGroups}
        activeBranches={activeBranches}
        selectedBranchId={selectedBranchId}
        userId={userId}
        currentFinancialYear={currentFinancialYear}
        currentCurrencyConversion={currentCurrencyConversion}
        fetchBankById={fetchBankById}
        generateLedgerCode={generateLedgerCode}
        onClose={closeModal}
        onSuccess={handleModalSuccess}
      />
    </>
  )
}

export default Bank