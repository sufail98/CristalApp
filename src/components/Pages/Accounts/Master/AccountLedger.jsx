import React, { useEffect, useState, useRef, useMemo } from 'react'
import ContentTable from '../../../Common/LayOut/ContentTable'
import Navbar from '../../../Common/Navbar'
import { useTranslation } from 'react-i18next'
import TextInput from '../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../utils/axiosConfig'
import { useSelector } from 'react-redux'
import { showToast } from '../../../../utils/toast'
import Swal from 'sweetalert2'
import { FaEdit, FaTrash } from 'react-icons/fa'
import { apps } from '../../../../utils/menuData'
import Modal from '../../../Common/Modal'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'

const BRANCH_ID = 1

const AccountLedger = () => {
  const [accountLedgers, setAccountLedgers] = useState([])
  const [accountGroups, setAccountGroups] = useState([])
  const [loading, setLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingEdit, setIsLoadingEdit] = useState(false)
  const [errors, setErrors] = useState({})

  const [search, setSearch] = useState('')

  const userId = useSelector((state) => state.auth.userData?.id)
  const selectedBranchId = useSelector((state) => state.auth.userData?.branchId) || BRANCH_ID
  const branches = useSelector((state) => state.auth.branches) || []
  const currentFinancialYear = useSelector((state) => state.auth.currentFinancialYear)
  const currentCurrencyConversion = useSelector((state) => state.auth.currentCurrencyConversion)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [mode, setMode] = useState('add')
  const [selectedRow, setSelectedRow] = useState(null)
  const [isDefaultLedger, setIsDefaultLedger] = useState(false)

  const [selectedBranches, setSelectedBranches] = useState([])
  const [branchDetails, setBranchDetails] = useState({})

  const activeBranches = useMemo(() => {
    return branches?.filter(b => b.activeStatus) || []
  }, [branches])

  const initialFormData = {
    ledgerCode: '',
    ledgerName: '',
    groupId: '',
    narration: '',
  }

  const [formData, setFormData] = useState(initialFormData)

  const { t } = useTranslation()
  const formRef = useRef(null)

  const accountsApp = apps.find((app) => app.url === '/accounts')
  const menus = accountsApp?.menus || []

  const isReadOnly = mode === 'view'
  const isEditMode = mode === 'edit'

  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('accountledger')

  /* ================= FETCH ACCOUNT LEDGERS ================= */

  const fetchAccountLedgers = async () => {
    try {
      setLoading(true)
      const res = await axiosInstance.post('account-ledgers', {
        group_ids: [5, 6, 28, 29],
        branchId: selectedBranchId
      })
      if (res.data && !res.data.error) {
        const processedData = (res.data || []).map(item => {
          let openingBalance = ''

          if (item.openingBalance !== undefined && item.openingBalance !== null && item.openingBalance !== '') {
            const balance = parseFloat(item.openingBalance)
            const crDr = item.crOrDr || ''
            openingBalance = !isNaN(balance) && balance !== 0
              ? `${balance.toFixed(2)} ${crDr}`
              : balance === 0 ? '0.00' : ''
          }
          else if (item.branchId && Array.isArray(item.branchId) && item.branchId.length > 0) {
            const matchingBranch = item.branchId.find(
              bd => String(bd.branchId) === String(selectedBranchId)
            )

            if (matchingBranch) {
              const balance = parseFloat(matchingBranch.openingBalance) || 0
              const crDr = matchingBranch.crOrDr || ''
              openingBalance = balance !== 0
                ? `${balance.toFixed(2)} ${crDr}`
                : '0.00'
            } else {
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

              if (totalCr > 0 && totalDr > 0) {
                const net = totalDr - totalCr
                openingBalance = net !== 0
                  ? `${Math.abs(net).toFixed(2)} ${net > 0 ? 'Dr' : 'Cr'}`
                  : '0.00'
              } else if (totalCr > 0) {
                openingBalance = `${totalCr.toFixed(2)} Cr`
              } else if (totalDr > 0) {
                openingBalance = `${totalDr.toFixed(2)} Dr`
              } else {
                openingBalance = '0.00'
              }
            }
          }
          else if (item.branchDetails && Array.isArray(item.branchDetails) && item.branchDetails.length > 0) {
            const matchingBranch = item.branchDetails.find(
              bd => String(bd.branchId) === String(selectedBranchId)
            )

            if (matchingBranch) {
              const balance = parseFloat(matchingBranch.openingBalance) || 0
              const crDr = matchingBranch.crOrDr || ''
              openingBalance = balance !== 0
                ? `${balance.toFixed(2)} ${crDr}`
                : '0.00'
            }
          }

          return {
            ...item,
            openingBalance: openingBalance,
          }
        })

        setAccountLedgers(processedData)
      }
    } catch (err) {
      console.error('Fetch account ledgers failed:', err)
      showToast.error(t('menus.accountLedgerPage.toast.error'))
    } finally {
      setLoading(false)
    }
  }

  /* ================= FETCH ACCOUNT GROUPS (FIXED) ================= */

  const fetchAccountGroups = async () => {
    try {
      const res = await axiosInstance.get('/accountgroups')
      
      // Handle different response structures
      let groupsData = []
      
      if (Array.isArray(res.data)) {
        groupsData = res.data
      } else if (res.data?.data && Array.isArray(res.data.data)) {
        groupsData = res.data.data
      } else if (res.data && typeof res.data === 'object') {
        groupsData = Object.values(res.data).filter(item => typeof item === 'object')
      }

      // ✅ Normalize the data to have consistent field names
      const normalizedGroups = groupsData.map(group => ({
        // Handle different ID field names
        id: group.groupId,
        // Handle different name field names
        name: group.accountGroupName,
        // Keep original data
        ...group
      }))

      
      
      setAccountGroups(normalizedGroups)
    } catch (error) {
      console.error('Error fetching account groups:', error)
    }
  }

  /* ================= FETCH LEDGER BY ID ================= */

  const fetchLedgerById = async (id) => {
    try {
      setIsLoadingEdit(true)
      const res = await axiosInstance.get(`/get-account-ledger-byId/${id}`)
      return res.data?.data || res.data
    } catch (err) {
      console.error('Fetch ledger by ID failed:', err)
      return null
    } finally {
      setIsLoadingEdit(false)
    }
  }

  /* ================= GENERATE LEDGER CODE ================= */

  const generateLedgerCode = async (groupId) => {
    try {
      const res = await axiosInstance.post('/generate-ledger-code', {
        branchId: selectedBranchId,
        groupId: groupId
      })
      setFormData(prev => ({
        ...prev,
        ledgerCode: res.data
      }))
    } catch (error) {
      console.error('Error generating ledger code:', error)
    }
  }

  useEffect(() => {
    fetchAccountLedgers()
    fetchAccountGroups()
  }, [selectedBranchId])

  /* ================= KEYBOARD SHORTCUTS ================= */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && (e.key === 'c' || e.key === 'C')) {
        const selectedText = window.getSelection()?.toString()
        if (selectedText && selectedText.length > 0) return

        const activeElement = document.activeElement
        const isInputField = activeElement?.tagName === 'INPUT' ||
          activeElement?.tagName === 'TEXTAREA'

        if (isInputField) {
          const selectionStart = activeElement.selectionStart
          const selectionEnd = activeElement.selectionEnd
          if (selectionStart !== selectionEnd) return
        }

        e.preventDefault()
        e.stopPropagation()

        if (isModalOpen) return

        openAddModal()
        return
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 's' && isModalOpen) {
        e.preventDefault()
        handleSave()
        return
      }

      if (e.key === 'Escape' && isModalOpen) {
        e.preventDefault()
        closeModal()
        return
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [isModalOpen, formData, selectedBranches, branchDetails])

  /* ================= MODAL HANDLERS ================= */

  const initializeBranches = () => {
    if (activeBranches && activeBranches.length > 0) {
      const firstBranchId = String(activeBranches[0].branchId)
      setSelectedBranches([firstBranchId])
      setBranchDetails({
        [firstBranchId]: {
          openingBalance: '',
          crOrDr: '2'
        }
      })
    } else {
      // ✅ Fallback: Use selectedBranchId if no active branches
      setSelectedBranches([String(selectedBranchId)])
      setBranchDetails({
        [String(selectedBranchId)]: {
          openingBalance: '',
          crOrDr: '2'
        }
      })
    }
  }

  const openAddModal = () => {
    setMode('add')
    setSelectedRow(null)
    setFormData(initialFormData)
    setIsDefaultLedger(false)
    setErrors({})
    initializeBranches()
    setIsModalOpen(true)
  }

  const openEditModal = async (row) => {
    setMode('edit')
    setSelectedRow(row)
    setErrors({})

    const id = row.ledgerId || row.id
    const freshData = await fetchLedgerById(id)

    if (freshData) {
      setIsDefaultLedger(freshData.default === true)

      if (freshData.branchId && Array.isArray(freshData.branchId)) {
        const branchIds = freshData.branchId.map(bd => String(bd.branchId))
        setSelectedBranches(branchIds)

        const details = {}
        freshData.branchId.forEach(bd => {
          details[String(bd.branchId)] = {
            openingBalance: bd.openingBalance?.toString() || '',
            crOrDr: bd.crOrDr === 'Cr' ? '1' : '2'
          }
        })
        setBranchDetails(details)
      } else if (freshData.branchId) {
        const branchArray = Array.isArray(freshData.branchId) ? freshData.branchId : [freshData.branchId]
        const branchIds = branchArray.map(id => String(id))
        setSelectedBranches(branchIds)

        const details = {}
        branchIds.forEach(id => {
          details[id] = {
            openingBalance: freshData.openingBalance?.toString() || '',
            crOrDr: freshData.crOrDr === 'Cr' ? '1' : '2'
          }
        })
        setBranchDetails(details)
      }

      setFormData({
        ledgerCode: freshData.ledgerCode || '',
        ledgerName: freshData.ledgerName || '',
        groupId: (freshData.groupId || freshData.GroupId)?.toString() || '',
        narration: freshData.narration || ''
      })
    } else {
      setFormData({
        ledgerCode: row.ledgerCode || '',
        ledgerName: row.ledgerName || '',
        groupId: (row.groupId || row.GroupId)?.toString() || '',
        narration: row.narration || ''
      })
      initializeBranches()
    }

    setIsModalOpen(true)
  }

  const openViewModal = async (row) => {
    setMode('view')
    setSelectedRow(row)
    setErrors({})

    const id = row.ledgerId || row.id
    const freshData = await fetchLedgerById(id)

    if (freshData) {
      if (freshData.branchId && Array.isArray(freshData.branchId)) {
        const branchIds = freshData.branchId.map(bd => String(bd.branchId))
        setSelectedBranches(branchIds)

        const details = {}
        freshData.branchId.forEach(bd => {
          details[String(bd.branchId)] = {
            openingBalance: bd.openingBalance?.toString() || '',
            crOrDr: bd.crOrDr === 'Cr' ? '1' : '2'
          }
        })
        setBranchDetails(details)
      }

      setFormData({
        ledgerCode: freshData.ledgerCode || '',
        ledgerName: freshData.ledgerName || '',
        groupId: (freshData.groupId || freshData.GroupId)?.toString() || '',
        narration: freshData.narration || ''
      })
    }

    setIsModalOpen(true)
  }

  const closeModal = () => {
    if (!isSaving && !isLoadingEdit) {
      setIsModalOpen(false)
      setSelectedRow(null)
      setFormData(initialFormData)
      setSelectedBranches([])
      setBranchDetails({})
      setErrors({})
      setIsDefaultLedger(false)
    }
  }

  /* ================= FORM HANDLERS ================= */

  const handleChange = (field, value) => {
    
    if (field === 'ledgerCode') {
      setFormData(prev => ({ ...prev, [field]: value.toUpperCase() }))
    } else {
      setFormData(prev => ({ ...prev, [field]: value }))
    }

    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }

    if (field === 'groupId' && value && mode === 'add') {
      generateLedgerCode(value)
    }
  }

  const handleBranchToggle = (branchId) => {
    const branchIdStr = String(branchId)
    setSelectedBranches(prev => {
      if (prev.includes(branchIdStr)) {
        const newBranches = prev.filter(id => id !== branchIdStr)
        setBranchDetails(prevDetails => {
          const newDetails = { ...prevDetails }
          delete newDetails[branchIdStr]
          return newDetails
        })
        return newBranches
      } else {
        setBranchDetails(prevDetails => ({
          ...prevDetails,
          [branchIdStr]: {
            openingBalance: '',
            crOrDr: '2'
          }
        }))
        return [...prev, branchIdStr]
      }
    })

    if (errors.branches) {
      setErrors(prev => ({ ...prev, branches: '' }))
    }
  }

  const handleSelectAllBranches = (checked) => {
    if (checked) {
      const allBranchIds = activeBranches.map(b => String(b.branchId))
      setSelectedBranches(allBranchIds)
      const newDetails = {}
      allBranchIds.forEach(id => {
        newDetails[id] = branchDetails[id] || { openingBalance: '', crOrDr: '2' }
      })
      setBranchDetails(newDetails)
    } else {
      setSelectedBranches([])
      setBranchDetails({})
    }
  }

  const handleBranchDetailChange = (branchId, field, value) => {
    setBranchDetails(prev => ({
      ...prev,
      [branchId]: {
        ...prev[branchId],
        [field]: value
      }
    }))
  }

  /* ================= VALIDATION ================= */

  const validateForm = () => {
    const newErrors = {}

    if (!formData.ledgerCode.trim()) {
      newErrors.ledgerCode = t('common.validation.required')
    }

    if (!formData.ledgerName.trim()) {
      newErrors.ledgerName = t('common.validation.required')
    }

    if (!formData.groupId) {
      newErrors.groupId = t('common.validation.required')
    }

    if (!selectedBranches || selectedBranches.length === 0) {
      newErrors.branches = t('menus.accountLedgerPage.form.branchRequired') || 'Please select at least one branch'
    }

    for (const branchId of selectedBranches) {
      const details = branchDetails[branchId]
      if (!details || !details.crOrDr) {
        newErrors.branches = t('menus.accountLedgerPage.form.crDrRequired') || 'Please select Cr/Dr for all selected branches'
        break
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving) return

    if (!validateForm()) return

    try {
      setIsSaving(true)

      const branchDetailsArray = selectedBranches.map(branchId => ({
        branchId: parseInt(branchId),
        openingBalance: parseFloat(branchDetails[branchId]?.openingBalance) || 0,
        crOrDr: branchDetails[branchId]?.crOrDr === '1' ? 'Cr' : 'Dr'
      }))

      const payload = {
        exchangeDate: currentFinancialYear?.date || '',
        exchangeRate: currentCurrencyConversion?.rate || '',
        currencyConversionId: currentCurrencyConversion?.currecyConversionId || '',
        activeFinancialYear_fromDate: currentFinancialYear?.fromDate || '',
        ledgerName: formData.ledgerName.trim(),
        groupId: parseInt(formData.groupId) || 1,
        narration: formData.narration.trim(),
        ledgerCode: formData.ledgerCode.trim(),
        branchDetails: branchDetailsArray,
        extraDate: new Date().toISOString().split('T')[0],
      }


      if (mode === 'add') {
        await axiosInstance.post('/save-account-ledger', {
          ...payload,
          CreatedUser: String(userId),
        })
        showToast.success(t('menus.accountLedgerPage.toast.added'))
      }

      if (mode === 'edit') {
        const id = selectedRow.ledgerId || selectedRow.id
        await axiosInstance.post(`/update-account-ledger/${id}`, {
          ...payload,
          ModifiedUser: String(userId),
        })
        showToast.success(t('menus.accountLedgerPage.toast.updated'))
      }

      await fetchAccountLedgers()
      closeModal()
    } catch (err) {
      console.error('Save failed:', err)
      const errorMessage = err?.message || t('menus.accountLedgerPage.toast.error')
      showToast.error(errorMessage)
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= DELETE ================= */

  const handleDelete = async (row) => {
    if (row?.default) {
      showToast.error(t('menus.accountLedgerPage.toast.defaultCannotDelete') || 'This is marked as default and cannot be deleted')
      return
    }

    const result = await Swal.fire({
      title: t('common.confirm.title'),
      text: t('menus.accountLedgerPage.confirm.delete'),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t('common.actions.delete'),
      cancelButtonText: t('common.actions.close'),
    })

    if (!result.isConfirmed) return

    try {
      setLoading(true)
      const id = row.ledgerId
      
      await axiosInstance.get(`/delete-account-ledger/${id}`)
      showToast.success(t('menus.accountLedgerPage.toast.deleted'))
      await fetchAccountLedgers()
    } catch (err) {
      console.error('Delete failed:', err)
      const errorMessage = err.response?.data?.message
      const finalMessage = errorMessage?.toLowerCase().includes('foreign key violation')
        ? t('foreeignKeyError') || 'Cannot delete: This record is linked to other data'
        : errorMessage || t('menus.accountLedgerPage.toast.error')
      showToast.error(finalMessage)
    } finally {
      setLoading(false)
    }
  }

  /* ================= SEARCH FILTER ================= */

  const filteredAccountLedgers = accountLedgers.filter((item) => {
    const searchLower = search.toLowerCase()
    return (
      item.ledgerCode?.toLowerCase().includes(searchLower) ||
      item.ledgerName?.toLowerCase().includes(searchLower) ||
      item.groupUnderName?.toLowerCase().includes(searchLower)
    )
  })

  /* ================= HELPER: Get Group Name ================= */

  const getGroupName = (groupId) => {
    const group = accountGroups.find(g => 
      String(g.id) === String(groupId) || 
      String(g.groupId) === String(groupId) ||
      String(g.AccountGroupId) === String(groupId)
    )
    return group?.name || group?.accountGroupName || '-'
  }

  /* ================= TABLE ================= */

  const columns = [
    {
      key: 'SNo',
      label: t('common.table.slNo'),
      width: '60px',
    },
    {
      key: 'ledgerCode',
      label: t('menus.accountLedgerPage.table.ledgerCode'),
      width: '120px',
    },
    {
      key: 'ledgerName',
      label: t('menus.accountLedgerPage.table.ledgerName'),
    },
    {
      key: 'openingBalance',
      label: t('menus.accountLedgerPage.table.openingBalance'),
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

  const showBranchGrid = activeBranches && activeBranches.length > 0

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
        subTitle={t('menus.accountLedgerPage.title')}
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
          data={filteredAccountLedgers}
          actions={actions}
          loading={loading}
          emptyMessage={t('menus.accountLedgerPage.empty')}
          maxHeight='calc(100vh - 105px)'

        />
      </div>

      <Modal
        isOpen={isModalOpen}
        title={t(`menus.accountLedgerPage.modal.${mode}`)}
        mode={mode}
        isSaving={isSaving}
        onClose={closeModal}
        onSave={handleSave}
        width="900px"
      >
        {isLoadingEdit ? (
          <div className="flex justify-center items-center py-8">
            <div className="text-sm text-gray-500">{t('common.loading')}</div>
          </div>
        ) : (
          <div className="space-y-4" ref={formRef}>
            {/* Ledger Name - Full width */}
            <TextInput
              label={t('menus.accountLedgerPage.form.ledgerName')}
              value={formData.ledgerName}
              readOnly={isReadOnly || (isEditMode && isDefaultLedger)}
              required
              error={errors.ledgerName}
              onChange={(e) => handleChange('ledgerName', e.target.value)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* ✅ FIXED: Group Select Box */}
              <div className="flex flex-col">
                <label className="text-sm font-medium text-gray-700 mb-1">
                  {t('menus.accountLedgerPage.form.group')} <span className="text-red-500">*</span>
                </label>
                <select
                  value={formData.groupId}
                  disabled={isReadOnly || (isEditMode && isDefaultLedger)}
                  className={`border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.groupId ? 'border-red-500' : 'border-gray-300'
                  } ${isReadOnly || (isEditMode && isDefaultLedger) ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}`}
                  onChange={(e) => handleChange('groupId', e.target.value)}
                >
                  <option value="">{t('common.select')}</option>
                  {accountGroups.map((group) => {
                    // ✅ Use normalized id and name
                    const groupId =  group.groupId
                    const groupName = group.accountGroupName 
                    
                    return (
                      <option key={groupId} value={groupId}>
                        {groupName}
                      </option>
                    )
                  })}
                </select>
                {errors.groupId && (
                  <span className="text-red-500 text-xs mt-1">{errors.groupId}</span>
                )}
                {/* Debug: Show count of groups */}
                {accountGroups.length === 0 && (
                  <span className="text-orange-500 text-xs mt-1">No groups loaded</span>
                )}
              </div>

              {/* Ledger Code */}
              <TextInput
                label={t('menus.accountLedgerPage.form.ledgerCode')}
                value={formData.ledgerCode}
                readOnly={isReadOnly || (isEditMode && isDefaultLedger)}
                required
                error={errors.ledgerCode}
                onChange={(e) => handleChange('ledgerCode', e.target.value)}
                style={{ textTransform: 'uppercase' }}
              />
            </div>

            {/* Narration */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">
                {t('common.narration')}
              </label>
              <textarea
                value={formData.narration}
                readOnly={isReadOnly}
                rows={2}
                className={`border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 border-gray-300 resize-none ${
                  isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                }`}
                onChange={(e) => handleChange('narration', e.target.value)}
              />
            </div>

            {/* Branches Section */}
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-medium text-gray-700">
                  {t('menus.accountLedgerPage.form.branches') || 'Branches'} <span className="text-red-500">*</span>
                </label>
                {showBranchGrid && activeBranches.length > 1 && !isReadOnly && (
                  <label className="flex items-center gap-1 text-xs text-gray-500 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBranches.length === activeBranches.length}
                      onChange={(e) => handleSelectAllBranches(e.target.checked)}
                      className="h-3 w-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                    Select All
                  </label>
                )}
              </div>

              <div className="border border-gray-300 rounded overflow-hidden">
                {/* Header */}
                <div className="grid grid-cols-[40px_1fr_120px_80px] items-center gap-2 px-3 py-2 bg-gray-50 border-b border-gray-300">
                  <span></span>
                  <span className="text-xs font-semibold text-gray-500 uppercase">Branch</span>
                  <span className="text-xs font-semibold text-gray-500 uppercase">Balance</span>
                  <span className="text-xs font-semibold text-gray-500 uppercase">Cr/Dr</span>
                </div>

                {/* Body */}
                <div className="divide-y divide-gray-200 max-h-48 overflow-y-auto">
                  {showBranchGrid && activeBranches.length > 0 ? (
                    activeBranches.map((branch) => {
                      const branchIdStr = String(branch.branchId)
                      const isSelected = selectedBranches.includes(branchIdStr)
                      const crOrDrValue = branchDetails[branchIdStr]?.crOrDr || ''
                      const showCrDrWarning = isSelected && !crOrDrValue

                      return (
                        <div
                          key={branch.branchId}
                          className={`grid grid-cols-[40px_1fr_120px_80px] items-center gap-2 px-3 py-2 ${
                            isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleBranchToggle(branch.branchId)}
                            disabled={isReadOnly}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-900 truncate" title={branch.branchCode || branch.branchName}>
                            {branch.branchCode || branch.branchName || `Branch ${branch.branchId}`}
                          </span>
                          <input
                            type="number"
                            step="0.01"
                            value={branchDetails[branchIdStr]?.openingBalance || ''}
                            onChange={(e) => handleBranchDetailChange(branchIdStr, 'openingBalance', e.target.value)}
                            disabled={!isSelected || isReadOnly}
                            className="w-full px-2 py-1 text-sm rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                            placeholder="0.00"
                          />
                          <select
                            value={crOrDrValue}
                            onChange={(e) => handleBranchDetailChange(branchIdStr, 'crOrDr', e.target.value)}
                            disabled={!isSelected || isReadOnly}
                            className={`w-full px-1 py-1 text-sm rounded border focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed ${
                              showCrDrWarning ? 'border-red-500 bg-red-50' : 'border-gray-300'
                            }`}
                          >
                            <option value="">-</option>
                            <option value="1">Cr</option>
                            <option value="2">Dr</option>
                          </select>
                        </div>
                      )
                    })
                  ) : (
                    // ✅ Single branch fallback when no active branches from Redux
                    <div className="grid grid-cols-[40px_1fr_120px_80px] items-center gap-2 px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selectedBranches.includes(String(selectedBranchId))}
                        onChange={() => handleBranchToggle(selectedBranchId)}
                        disabled={isReadOnly}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600"
                      />
                      <span className="text-sm text-gray-900">Branch {selectedBranchId}</span>
                      <input
                        type="number"
                        step="0.01"
                        value={branchDetails[String(selectedBranchId)]?.openingBalance || ''}
                        onChange={(e) => handleBranchDetailChange(String(selectedBranchId), 'openingBalance', e.target.value)}
                        disabled={!selectedBranches.includes(String(selectedBranchId)) || isReadOnly}
                        className="w-full px-2 py-1 text-sm rounded border border-gray-300"
                        placeholder="0.00"
                      />
                      <select
                        value={branchDetails[String(selectedBranchId)]?.crOrDr || ''}
                        onChange={(e) => handleBranchDetailChange(String(selectedBranchId), 'crOrDr', e.target.value)}
                        disabled={!selectedBranches.includes(String(selectedBranchId)) || isReadOnly}
                        className="w-full px-1 py-1 text-sm rounded border border-gray-300"
                      >
                        <option value="">-</option>
                        <option value="1">Cr</option>
                        <option value="2">Dr</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {errors.branches && (
                <span className="text-red-500 text-xs mt-1">{errors.branches}</span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

export default AccountLedger