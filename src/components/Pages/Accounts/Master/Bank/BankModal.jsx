// src/components/pages/accounts/masters/Bank/BankModal.jsx
import React, { useEffect, useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import Modal from '../../../../Common/Modal'
import TextInput from '../../../../Common/LayOut/Textinput'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { FaChevronDown } from 'react-icons/fa'

// Saudi Banks List
const SAUDI_BANKS = [
  "Al Rajhi Bank",
  "Alinma Bank",
  "Arab National Bank (ANB)",
  "Bank AlJazira",
  "Banque Saudi Fransi (BSF)",
  "Gulf International Bank (GIB)",
  "Riyad Bank",
  "Saudi Awwal Bank (SAB)",
  "Saudi Investment Bank",
  "Saudi National Bank (SNB)",
]

// Initial Form State
const initialFormData = {
  ledgerCode: '',
  ledgerName: '',
  groupId: '',
  accountNo: '',
  bankaccname: '',
  bankname: '',
  ibanno: '',
  bankBranchName: '',
  bankSwiftCode: '',
}

const BankModal = ({
  isOpen,
  mode,
  selectedRow,
  accountGroups,
  activeBranches,
  selectedBranchId,
  userId,
  currentFinancialYear,
  currentCurrencyConversion,
  fetchBankById,
  generateLedgerCode,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation()
  const formRef = useRef(null)
  const bankDropdownRef = useRef(null)
  const ledgerNameRef = useRef(null)

  // Form State
  const [formData, setFormData] = useState(initialFormData)
  const [selectedBranches, setSelectedBranches] = useState([])
  const [branchDetails, setBranchDetails] = useState({})
  const [errors, setErrors] = useState({})
  const [isDefaultLedger, setIsDefaultLedger] = useState(false)

  // UI State
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingEdit, setIsLoadingEdit] = useState(false)
  const [showBankDropdown, setShowBankDropdown] = useState(false)

  // Computed
  const isReadOnly = mode === 'view'
  const isEditMode = mode === 'edit'
  const showBranchGrid = activeBranches && activeBranches.length > 0

  /* ================= INITIALIZE BRANCHES ================= */

  const initializeBranches = () => {
    if (activeBranches && activeBranches.length > 0) {
      const firstBranchId = String(activeBranches[0].branchId)
      setSelectedBranches([firstBranchId])
      setBranchDetails({
        [firstBranchId]: { openingBalance: '', crOrDr: '2' }
      })
    } else {
      setSelectedBranches([String(selectedBranchId)])
      setBranchDetails({
        [String(selectedBranchId)]: { openingBalance: '', crOrDr: '2' }
      })
    }
  }

  /* ================= LOAD DATA ON OPEN ================= */

  useEffect(() => {
    if (!isOpen) return

    const loadData = async () => {
      if (mode === 'add') {
        // Reset form for add mode
        setFormData(initialFormData)
        setIsDefaultLedger(false)
        setErrors({})
        initializeBranches()

        // Focus on first field
        setTimeout(() => {
          ledgerNameRef.current?.focus()
        }, 100)
      } else if (selectedRow) {
        // Load data for edit/view mode
        setIsLoadingEdit(true)
        const id = selectedRow.ledgerId || selectedRow.id
        const freshData = await fetchBankById(id)

        if (freshData) {
          setIsDefaultLedger(freshData.default === true)

          // Handle branch data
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
          } else {
            initializeBranches()
          }

          // Set form data
          setFormData({
            ledgerCode: freshData.ledgerCode || '',
            ledgerName: freshData.ledgerName || '',
            groupId: (freshData.groupId || freshData.GroupId)?.toString() || '',
            accountNo: freshData.accountNo || '',
            bankaccname: freshData.bankaccname || '',
            bankname: freshData.bankname || '',
            ibanno: freshData.ibanno || '',
            bankBranchName: freshData.bankBranchName || '',
            bankSwiftCode: freshData.bankSwiftCode || '',
          })
        } else {
          // Fallback to row data
          setFormData({
            ledgerCode: selectedRow.ledgerCode || '',
            ledgerName: selectedRow.ledgerName || '',
            groupId: (selectedRow.groupId || selectedRow.GroupId)?.toString() || '',
            accountNo: selectedRow.accountNo || '',
            bankaccname: selectedRow.bankaccname || '',
            bankname: selectedRow.bankname || '',
            ibanno: selectedRow.ibanno || '',
            bankBranchName: selectedRow.bankBranchName || '',
            bankSwiftCode: selectedRow.bankSwiftCode || '',
          })
          initializeBranches()
        }

        setErrors({})
        setIsLoadingEdit(false)
      }
    }

    loadData()
  }, [isOpen, mode, selectedRow])

  /* ================= CLICK OUTSIDE DROPDOWN ================= */

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (bankDropdownRef.current && !bankDropdownRef.current.contains(event.target)) {
        setShowBankDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  /* ================= KEYBOARD SHORTCUTS ================= */

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e) => {
      // Ctrl+S - Save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        if (!isReadOnly) {
          handleSave()
        }
      }

      // Escape - Close
      if (e.key === 'Escape') {
        e.preventDefault()
        handleClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [isOpen, formData, selectedBranches, branchDetails, isReadOnly])

  /* ================= FORM HANDLERS ================= */

  const handleChange = (field, value) => {
    if (field === 'ledgerCode') {
      setFormData(prev => ({ ...prev, [field]: value.toUpperCase() }))
    } else {
      setFormData(prev => ({ ...prev, [field]: value }))
    }

    // Clear error
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }

    // Generate ledger code when group changes in add mode
    if (field === 'groupId' && value && mode === 'add') {
      handleGenerateLedgerCode(value)
    }
  }

  const handleGenerateLedgerCode = async (groupId) => {
    const code = await generateLedgerCode(groupId)
    if (code) {
      setFormData(prev => ({ ...prev, ledgerCode: code }))
    }
  }

  const handleBankSelect = (bankName) => {
    setFormData(prev => ({ ...prev, bankname: bankName }))
    setShowBankDropdown(false)
  }

  /* ================= BRANCH HANDLERS ================= */

  const handleBranchToggle = (branchId) => {
    const branchIdStr = String(branchId)

    setSelectedBranches(prev => {
      if (prev.includes(branchIdStr)) {
        // Remove branch
        setBranchDetails(prevDetails => {
          const newDetails = { ...prevDetails }
          delete newDetails[branchIdStr]
          return newDetails
        })
        return prev.filter(id => id !== branchIdStr)
      } else {
        // Add branch
        setBranchDetails(prevDetails => ({
          ...prevDetails,
          [branchIdStr]: { openingBalance: '', crOrDr: '2' }
        }))
        return [...prev, branchIdStr]
      }
    })

    // Clear branch error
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

    if (!formData.ledgerName.trim()) {
      newErrors.ledgerName = t('common.validation.required')
    }

    if (!formData.ledgerCode.trim()) {
      newErrors.ledgerCode = t('common.validation.required')
    }

    if (!formData.groupId) {
      newErrors.groupId = t('common.validation.required')
    }

    if (!selectedBranches || selectedBranches.length === 0) {
      newErrors.branches = t('menus.bankPage.form.branchRequired') || 'Please select at least one branch'
    }

    // Validate Cr/Dr for all selected branches
    for (const branchId of selectedBranches) {
      const details = branchDetails[branchId]
      if (!details || !details.crOrDr) {
        newErrors.branches = t('menus.bankPage.form.crDrRequired') || 'Please select Cr/Dr for all selected branches'
        break
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /* ================= SAVE ================= */

  const handleSave = async () => {
    if (isSaving || isReadOnly) return

    if (!validateForm()) return

    try {
      setIsSaving(true)

      // Prepare branch details array
      const branchDetailsArray = selectedBranches.map(branchId => ({
        branchId: parseInt(branchId),
        openingBalance: parseFloat(branchDetails[branchId]?.openingBalance) || 0,
        crOrDr: branchDetails[branchId]?.crOrDr === '1' ? 'Cr' : 'Dr'
      }))

      // Prepare payload
      const payload = {
        exchangeDate: currentCurrencyConversion?.date || '',
        exchangeRate: currentCurrencyConversion?.rate || '',
        currencyConversionId: currentCurrencyConversion?.currecyConversionId || '',
        activeFinancialYear_fromDate: currentFinancialYear?.fromDate || '',
        ledgerName: formData.ledgerName.trim(),
        groupId: parseInt(formData.groupId) || 1,
        narration: `Opening ${formData.ledgerName.trim()} account`,
        ledgerCode: formData.ledgerCode.trim(),
        accountNo: formData.accountNo?.trim() || '',
        bankaccname: formData.bankaccname?.trim() || '',
        bankname: formData.bankname?.trim() || '',
        ibanno: formData.ibanno?.trim() || '',
        bankBranchName: formData.bankBranchName?.trim() || '',
        bankSwiftCode: formData.bankSwiftCode?.trim() || '',
        branchDetails: branchDetailsArray,
        extraDate: new Date().toISOString().split('T')[0],
      }

      if (mode === 'add') {
        await axiosInstance.post('/save-account-ledger', {
          ...payload,
          CreatedUser: String(userId),
        })
        showToast.success(t('menus.bankPage.toast.added'))
      }

      if (mode === 'edit') {
        const id = selectedRow.ledgerId || selectedRow.id
        await axiosInstance.post(`/update-account-ledger/${id}`, {
          ...payload,
          ModifiedUser: String(userId),
        })
        showToast.success(t('menus.bankPage.toast.updated'))
      }

      onSuccess()
    } catch (err) {
      console.error('Save failed:', err)
      const errorMessage = err?.response?.data?.message || err?.message || t('menus.bankPage.toast.error')
      showToast.error(errorMessage)
    } finally {
      setIsSaving(false)
    }
  }

  /* ================= CLOSE HANDLER ================= */

  const handleClose = () => {
    if (!isSaving && !isLoadingEdit) {
      setFormData(initialFormData)
      setSelectedBranches([])
      setBranchDetails({})
      setErrors({})
      setShowBankDropdown(false)
      setIsDefaultLedger(false)
      onClose()
    }
  }

  /* ================= RENDER ================= */

  return (
    <Modal
      isOpen={isOpen}
      title={t(`bankPage.modal.${mode}`)}
      mode={mode}
      isSaving={isSaving}
      onClose={handleClose}
      onSave={handleSave}
      width="900px"
    >
      {isLoadingEdit ? (
        <div className="flex justify-center items-center py-8">
          <div className="text-sm text-gray-500">{t('common.loading')}</div>
        </div>
      ) : (
        <div className="space-y-4" ref={formRef}>
          {/* Bank Registered Name - Full Width */}
          <TextInput
            ref={ledgerNameRef}
            label={t('bankPage.form.ledgerName')}
            value={formData.ledgerName}
            readOnly={isReadOnly || (isEditMode && isDefaultLedger)}
            required
            error={errors.ledgerName}
            onChange={(e) => handleChange('ledgerName', e.target.value)}
            placeholder={t('menus.bankPage.form.ledgerNamePlaceholder')}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Bank Name with Dropdown */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">
                {t('menus.bankPage.form.bankname')}
              </label>
              <div className="relative" ref={bankDropdownRef}>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.bankname}
                    readOnly={isReadOnly}
                    placeholder={t('menus.bankPage.form.banknamePlaceholder')}
                    className={`w-full border rounded-md px-3 py-2 text-sm pr-8 focus:outline-none focus:ring-2 focus:ring-blue-500 border-gray-300 ${
                      isReadOnly ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'
                    }`}
                    onChange={(e) => handleChange('bankname', e.target.value)}
                  />
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => setShowBankDropdown(prev => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <FaChevronDown
                        size={12}
                        className={`transition-transform duration-200 ${showBankDropdown ? 'rotate-180' : ''}`}
                      />
                    </button>
                  )}
                </div>
                {showBankDropdown && !isReadOnly && (
                  <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-48 overflow-y-auto">
                    {SAUDI_BANKS.map((bank) => (
                      <button
                        key={bank}
                        type="button"
                        onClick={() => handleBankSelect(bank)}
                        className={`w-full text-left px-3 py-2 text-sm hover:bg-blue-50 transition-colors ${
                          formData.bankname === bank ? 'bg-blue-50 font-medium' : ''
                        }`}
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Account Group Select */}
            <div className="flex flex-col">
              <label className="text-sm font-medium text-gray-700 mb-1">
                {t('menus.bankPage.form.group')} <span className="text-red-500">*</span>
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
                {accountGroups.map((group) => (
                  <option key={group.groupId} value={group.groupId}>
                    {group.accountGroupName}
                  </option>
                ))}
              </select>
              {errors.groupId && (
                <span className="text-red-500 text-xs mt-1">{errors.groupId}</span>
              )}
            </div>

            {/* Ledger Code */}
            <TextInput
              label={t('menus.bankPage.form.ledgerCode')}
              value={formData.ledgerCode}
              readOnly={isReadOnly || (isEditMode && isDefaultLedger)}
              required
              error={errors.ledgerCode}
              onChange={(e) => handleChange('ledgerCode', e.target.value)}
              placeholder={t('menus.bankPage.form.ledgerCodePlaceholder')}
              style={{ textTransform: 'uppercase' }}
            />

            {/* Bank Account Name */}
            <TextInput
              label={t('menus.bankPage.form.bankaccname')}
              value={formData.bankaccname}
              readOnly={isReadOnly}
              onChange={(e) => handleChange('bankaccname', e.target.value)}
              placeholder={t('menus.bankPage.form.bankaccnamePlaceholder')}
            />

            {/* IBAN Number */}
            <TextInput
              label={t('menus.bankPage.form.ibanno')}
              value={formData.ibanno}
              readOnly={isReadOnly}
              onChange={(e) => handleChange('ibanno', e.target.value)}
              placeholder={t('menus.bankPage.form.ibannoPlaceholder')}
            />

            {/* Bank Branch Name */}
            <TextInput
              label={t('menus.bankPage.form.bankBranchName')}
              value={formData.bankBranchName}
              readOnly={isReadOnly}
              onChange={(e) => handleChange('bankBranchName', e.target.value)}
              placeholder={t('menus.bankPage.form.bankBranchNamePlaceholder')}
            />

            {/* Account Number */}
            <TextInput
              label={t('menus.bankPage.form.accountNo')}
              value={formData.accountNo}
              readOnly={isReadOnly}
              onChange={(e) => handleChange('accountNo', e.target.value)}
              placeholder={t('menus.bankPage.form.accountNoPlaceholder')}
            />

            {/* SWIFT Code */}
            <TextInput
              label={t('menus.bankPage.form.bankSwiftCode')}
              value={formData.bankSwiftCode}
              readOnly={isReadOnly}
              onChange={(e) => handleChange('bankSwiftCode', e.target.value)}
              placeholder={t('menus.bankPage.form.bankSwiftCodePlaceholder')}
            />
          </div>

          {/* Branches Section */}
          <BranchesSection
            activeBranches={activeBranches}
            selectedBranches={selectedBranches}
            branchDetails={branchDetails}
            selectedBranchId={selectedBranchId}
            showBranchGrid={showBranchGrid}
            isReadOnly={isReadOnly}
            errors={errors}
            onBranchToggle={handleBranchToggle}
            onSelectAll={handleSelectAllBranches}
            onBranchDetailChange={handleBranchDetailChange}
            t={t}
          />
        </div>
      )}
    </Modal>
  )
}

/* ================= BRANCHES SECTION SUB-COMPONENT ================= */

const BranchesSection = ({
  activeBranches,
  selectedBranches,
  branchDetails,
  selectedBranchId,
  showBranchGrid,
  isReadOnly,
  errors,
  onBranchToggle,
  onSelectAll,
  onBranchDetailChange,
  t
}) => {
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <label className="text-sm font-medium text-gray-700">
          {t('bankPage.form.branches')} <span className="text-red-500">*</span>
        </label>
        {showBranchGrid && activeBranches.length > 1 && !isReadOnly && (
          <label className="flex items-center gap-1 text-xs text-gray-500 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedBranches.length === activeBranches.length}
              onChange={(e) => onSelectAll(e.target.checked)}
              className="h-3 w-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            {t('common.selectAll') || 'Select All'}
          </label>
        )}
      </div>

      <div className="border border-gray-300 rounded overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-[40px_1fr_120px_80px] items-center gap-2 px-3 py-2 bg-gray-50 border-b border-gray-300">
          <span></span>
          <span className="text-xs font-semibold text-gray-500 uppercase">
            {t('bankPage.form.branch')}
          </span>
          <span className="text-xs font-semibold text-gray-500 uppercase">
            {t('bankPage.form.balance')}
          </span>
          <span className="text-xs font-semibold text-gray-500 uppercase">
            {t('bankPage.form.crDr')}
          </span>
        </div>

        {/* Body */}
        <div className="divide-y divide-gray-200 max-h-48 overflow-y-auto">
          {showBranchGrid && activeBranches.length > 0 ? (
            activeBranches.map((branch) => (
              <BranchRow
                key={branch.branchId}
                branch={branch}
                selectedBranches={selectedBranches}
                branchDetails={branchDetails}
                isReadOnly={isReadOnly}
                onBranchToggle={onBranchToggle}
                onBranchDetailChange={onBranchDetailChange}
              />
            ))
          ) : (
            <SingleBranchRow
              branchId={selectedBranchId}
              selectedBranches={selectedBranches}
              branchDetails={branchDetails}
              isReadOnly={isReadOnly}
              onBranchToggle={onBranchToggle}
              onBranchDetailChange={onBranchDetailChange}
            />
          )}
        </div>
      </div>

      {errors.branches && (
        <span className="text-red-500 text-xs mt-1">{errors.branches}</span>
      )}
    </div>
  )
}

/* ================= BRANCH ROW SUB-COMPONENT ================= */

const BranchRow = ({
  branch,
  selectedBranches,
  branchDetails,
  isReadOnly,
  onBranchToggle,
  onBranchDetailChange
}) => {
  const branchIdStr = String(branch.branchId)
  const isSelected = selectedBranches.includes(branchIdStr)
  const crOrDrValue = branchDetails[branchIdStr]?.crOrDr || ''
  const showCrDrWarning = isSelected && !crOrDrValue

  return (
    <div
      className={`grid grid-cols-[40px_1fr_120px_80px] items-center gap-2 px-3 py-2 transition-colors ${
        isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
      }`}
    >
      <input
        type="checkbox"
        checked={isSelected}
        onChange={() => onBranchToggle(branch.branchId)}
        disabled={isReadOnly}
        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
      />
      <span
        className="text-sm text-gray-900 truncate"
        title={branch.branchCode || branch.branchName}
      >
        {branch.branchCode || branch.branchName || `Branch ${branch.branchId}`}
      </span>
      <input
        type="number"
        step="0.01"
        value={branchDetails[branchIdStr]?.openingBalance || ''}
        onChange={(e) => onBranchDetailChange(branchIdStr, 'openingBalance', e.target.value)}
        disabled={!isSelected || isReadOnly}
        className="w-full px-2 py-1 text-sm rounded border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
        placeholder="0.00"
      />
      <select
        value={crOrDrValue}
        onChange={(e) => onBranchDetailChange(branchIdStr, 'crOrDr', e.target.value)}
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
}

/* ================= SINGLE BRANCH ROW (FALLBACK) ================= */

const SingleBranchRow = ({
  branchId,
  selectedBranches,
  branchDetails,
  isReadOnly,
  onBranchToggle,
  onBranchDetailChange
}) => {
  const branchIdStr = String(branchId)
  const isSelected = selectedBranches.includes(branchIdStr)
  const crOrDrValue = branchDetails[branchIdStr]?.crOrDr || ''
  const showCrDrWarning = isSelected && !crOrDrValue

  return (
    <div
      className={`grid grid-cols-[40px_1fr_120px_80px] items-center gap-2 px-3 py-2 ${
        isSelected ? 'bg-blue-50' : ''
      }`}
    >
      <input
        type="checkbox"
        checked={isSelected}
        onChange={() => onBranchToggle(branchId)}
        disabled={isReadOnly}
        className="h-4 w-4 rounded border-gray-300 text-blue-600"
      />
      <span className="text-sm text-gray-900">Branch {branchId}</span>
      <input
        type="number"
        step="0.01"
        value={branchDetails[branchIdStr]?.openingBalance || ''}
        onChange={(e) => onBranchDetailChange(branchIdStr, 'openingBalance', e.target.value)}
        disabled={!isSelected || isReadOnly}
        className="w-full px-2 py-1 text-sm rounded border border-gray-300 disabled:bg-gray-100"
        placeholder="0.00"
      />
      <select
        value={crOrDrValue}
        onChange={(e) => onBranchDetailChange(branchIdStr, 'crOrDr', e.target.value)}
        disabled={!isSelected || isReadOnly}
        className={`w-full px-1 py-1 text-sm rounded border disabled:bg-gray-100 ${
          showCrDrWarning ? 'border-red-500 bg-red-50' : 'border-gray-300'
        }`}
      >
        <option value="">-</option>
        <option value="1">Cr</option>
        <option value="2">Dr</option>
      </select>
    </div>
  )
}

export default BankModal