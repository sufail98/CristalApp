import React, { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import apps from '../../../../../utils/menuData'
import Navbar from '../../../../Common/Navbar'
import ReceiptVoucherHeader from './ReceiptVoucherHeader'
import ReceiptVoucherGrid from './ReceiptVoucherGrid'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Loading from '../../../../Common/Loading'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

// ── Default row template ───────────────────────────────────────────
const emptyReceiptDetail = {
    SlNo: 0,
    ledgerId: '',
    amount: 0,
    Narration: '',
    chequeNo: '',
    chequeDate: null,
    currencyConversionId: 1,
}

// ── Default header state ───────────────────────────────────────────
const defaultHeader = {
    receiptMasterId: '',
    voucherNo: '',
    voucherType:'Receipt Voucher',
    suffixPrefixId: '',
    voucherCode: '',
    date: new Date().toISOString().split('T')[0],
    ledgerId: '',
    narration: '',
    totalAmount: 0,
    userId: '',
    employeeId: 1,
    costCentreId: '',
    ReferenceNo: '',
    ReferenceDate: new Date().toISOString().split('T')[0],
    postedStatus: 'Draft',
    postedBy: '',
    postedDate: '',
    vanExecutiveId: '',
    branchId: 1,
    yearId: 1,
    CreatedUser: '',
    exchangeRate: 1.0,
    exchangeDate: new Date().toISOString().split('T')[0],
}

// ── Static dropdown option lists ───────────────────────────────────
const costCentreOptions = [
    { label: 'Head Office', value: 1 },
    { label: 'Branch Office', value: 2 },
    { label: 'Factory', value: 3 },
]

const branchOptions = [
    { label: 'Main Branch', value: 1 },
    { label: 'Sub Branch', value: 2 },
]

const currencyOptions = [
    { label: 'USD', value: 1 },
    { label: 'EUR', value: 2 },
    { label: 'INR', value: 3 },
]

const suffixPrefixOptions = [
    { label: 'RV-2026', value: 1 },
    { label: 'RV-2025', value: 2 },
]

const postedStatusOptions = [
    { label: 'Draft', value: 'Draft' },
    { label: 'Posted', value: 'Posted' },
    { label: 'Cancelled', value: 'Cancelled' },
]

const ReceiptVoucherForm = () => {
    const { userData } = useSelector((state) => state.auth)

    const location = useLocation()
    const navigate = useNavigate()
    const { receiptMasterId } = useParams()
    const { menus = [] } = location.state || {}
    const { t } = useTranslation()
    const appData = apps.find((a) => a.url === '/accounts')

    const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('receipt')

    // Check if editing based on useParams
    const isEditMode = Boolean(receiptMasterId)

    // ── State ──────────────────────────────────────────────────────
    const [header, setHeader] = useState(defaultHeader)
    const [receiptDetails, setReceiptDetails] = useState([
        { ...emptyReceiptDetail, SlNo: 1 },
        { ...emptyReceiptDetail, SlNo: 2 },
    ])
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)
    const [editDataLoading, setEditDataLoading] = useState(false)
    const [voucherCode, setVoucherCode] = useState('');
    const [voucherNoGenarating, setVoucherNumberGenarating] = useState(false);

    // ── Ledger options from API ────────────────────────────────────
    const [ledgerOptions, setLedgerOptions] = useState([])
    const [ledgerLoading, setLedgerLoading] = useState(false)

    // ── Cash/Bank ledger options (for header ledgerId) ─────────────
    const [cashBankLedgerOptions, setCashBankLedgerOptions] = useState([])
    const [cashBankLedgerLoading, setCashBankLedgerLoading] = useState(false)


    const genarateReciptVoucherNo = useCallback(async (branchId, yearId) => {
        setVoucherNumberGenarating(true)
        try {
            const response = await axiosInstance.get(`get-generated-voucherNo?voucherType=Receipt Voucher&branchId=${branchId}&yearId=${yearId}`);
            const code = response.voucherCode
            setVoucherCode(code)

            if (!isEditMode) {
                setHeader(prev => ({ ...prev, voucherCode: code }))
            }

        } catch (error) {
            console.error(error);
        } finally {
            setVoucherNumberGenarating(false)
        }
    }, [isEditMode])

    // ── Fetch ledgers from API (for detail rows) ───────────────────
    const fetchLedgers = useCallback(async (branchId) => {
        setLedgerLoading(true)
        try {
            const res = await axiosInstance.post('/account-ledgers', {
                group_ids: [5, 8],
                branchId: branchId,
            })

            const options = (res.data?.data || res.data || []).map(
                (ledger) => ({
                    label: ledger.ledgerName || ledger.name || ledger.label,
                    value: ledger.ledgerId || ledger.id || ledger.value,
                })
            )

            setLedgerOptions(options)
        } catch (err) {
            console.error('Failed to fetch ledgers:', err)
            showToast.error('Failed to load ledger accounts')
            setLedgerOptions([])
        } finally {
            setLedgerLoading(false)
        }
    }, [])

    // ── Fetch cash/bank ledgers (for header) ───────────────────────
    const fetchCashBankLedgers = useCallback(async (branchId) => {
        setCashBankLedgerLoading(true)
        try {
            const res = await axiosInstance.post('/account-ledgers', {
                group_ids: [5, 6],
                branchId: branchId,
            })

            const options = (res.data?.data || res.data || []).map(
                (ledger) => ({
                    label: ledger.ledgerName || ledger.name || ledger.label,
                    value: ledger.ledgerId || ledger.id || ledger.value,
                })
            )

            setCashBankLedgerOptions(options)
        } catch (err) {
            console.error('Failed to fetch cash/bank ledgers:', err)
            setCashBankLedgerOptions([])
        } finally {
            setCashBankLedgerLoading(false)
        }
    }, [])

    // ── Fetch ledgers on mount and when branchId changes ───────────
    useEffect(() => {
        const branchId = header.branchId || 1
        fetchLedgers(branchId)
        fetchCashBankLedgers(branchId)
    }, [header.branchId, fetchLedgers, fetchCashBankLedgers])


    useEffect(() => {
    if (!isEditMode) {
            const branchId = header.branchId || 1
            const yearId = header.yearId || 1
            genarateReciptVoucherNo(branchId, yearId)
        }
    }, [isEditMode, genarateReciptVoucherNo, header.branchId, header.yearId])

    // ── Helper to format date string ──────────────────────────────
    const formatDate = useCallback((dateStr) => {
        if (!dateStr) return ''
        return dateStr.split('T')[0].split(' ')[0]
    }, [])

    // ── Fetch edit data from API using receiptMasterId ────────────
    const fetchEditData = useCallback(async () => {
        if (!receiptMasterId) return

        setEditDataLoading(true)
        try {
            const res = await axiosInstance.get(
                `get-sales-receipt-byId/${receiptMasterId}`
            )

            const editData = res.data

            // ── Populate header ───────────────────────────────────
            setHeader({
                receiptMasterId: editData.ReceiptMasterId || editData.receiptMasterId || '',
                voucherNo: editData.voucherNo || '',
                 voucherType:'Receipt Voucher',
                suffixPrefixId: editData.suffixPrefixId || '',
                voucherCode: editData.voucherCode || editData.ReceiptNo || '',
                date: formatDate(editData.date),
                ledgerId: editData.ledgerId || '',
                narration: editData.narration || '',
                totalAmount: parseFloat(editData.totalAmount) || 0,
                userId: editData.userId || '',
                employeeId: editData.employeeId || 1,
                costCentreId: editData.costCentreId || '',
                ReferenceNo: editData.ReferenceNo || editData.referenceNo || '',
                ReferenceDate: formatDate(editData.ReferenceDate || editData.referenceDate),
                postedStatus: editData.postedStatus || 'Draft',
                postedBy: editData.postedBy || '',
                postedDate: formatDate(editData.postedDate),
                vanExecutiveId: editData.vanExecutiveId || '',
                branchId: editData.branchId || 1,
                CreatedUser: editData.CreatedUser || editData.createdUser || '',
                exchangeRate: parseFloat(editData.exchangeRate) || 1.0,
                exchangeDate: formatDate(editData.exchangeDate || editData.date),
            })

            // ── Populate receipt details ──────────────────────────
            if (editData.receiptDetails?.length) {
                const mappedReceiptDetails = editData.receiptDetails.map(
                    (detail, index) => ({
                        receiptDetailsId: detail.ReceiptDetailsId || detail.receiptDetailsId || '',
                        receiptMasterId: detail.ReceiptMasterId || detail.receiptMasterId || '',
                        SlNo: detail.SlNo || index + 1,
                        ledgerId: detail.ledgerId || '',
                        ledgerName: detail.ledgerName || '',
                        amount: parseFloat(detail.amount) || 0,
                        Narration: detail.Narration || detail.narration || '',
                        chequeNo: detail.chequeNo || '',
                        chequeDate: formatDate(detail.chequeDate),
                        currencyConversionId: detail.currencyConversionId || 1,
                    })
                )
                setReceiptDetails(mappedReceiptDetails)
            }
        } catch (err) {
            console.error('Failed to fetch receipt voucher:', err)
            showToast.error(
                err?.response?.data?.message ||
                    'Failed to load Receipt Voucher data'
            )
        } finally {
            setEditDataLoading(false)
        }
    }, [receiptMasterId, formatDate, navigate, menus])

    // ── Trigger fetch on mount when in edit mode ──────────────────
    useEffect(() => {
        if (isEditMode) {
            fetchEditData()
        }
    }, [isEditMode, fetchEditData])

    // ── Derived total ─────────────────────────────────────────────
    const totalAmount = receiptDetails.reduce(
        (sum, r) => sum + (parseFloat(r.amount) || 0),
        0
    )

    // ── Header change handler ─────────────────────────────────────
    const handleHeaderChange = useCallback((field, value) => {
        setHeader((prev) => ({ ...prev, [field]: value }))
        setErrors((prev) => ({ ...prev, [field]: '' }))
    }, [])

    // ── Receipt Details handlers ──────────────────────────────────
    const handleReceiptDetailChange = useCallback((index, field, value) => {
        setReceiptDetails((prev) => {
            const updated = [...prev]
            updated[index] = { ...updated[index], [field]: value }
            return updated
        })
        setErrors((prev) => ({ ...prev, [`rd_${index}_${field}`]: '' }))
    }, [])

    const addReceiptDetailRow = useCallback(() => {
        setReceiptDetails((prev) => [
            ...prev,
            {
                ...emptyReceiptDetail,
                SlNo: prev.length + 1,
            },
        ])
    }, [])

    const removeReceiptDetailRow = useCallback(
        (index) => {
            if (receiptDetails.length <= 1) return
            setReceiptDetails((prev) =>
                prev
                    .filter((_, i) => i !== index)
                    .map((row, i) => ({ ...row, SlNo: i + 1 }))
            )
        },
        [receiptDetails.length]
    )

    // ── Validation ────────────────────────────────────────────────
    const validate = useCallback(() => {
        const newErrors = {}

        if (!header.date) newErrors.date = 'Date is required'
        if (!header.voucherCode)
            newErrors.voucherCode = 'Voucher code is required'
        if (!header.ledgerId)
            newErrors.ledgerId = 'Cash/Bank account is required'

        receiptDetails.forEach((row, i) => {
            if (!row.ledgerId)
                newErrors[`rd_${i}_ledgerId`] = 'Ledger is required'
            if ((parseFloat(row.amount) || 0) === 0) {
                newErrors[`rd_${i}_amount`] = 'Amount is required'
            }
        })

        if (totalAmount <= 0) {
            newErrors.totalAmount = 'Total amount must be greater than zero'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [header, receiptDetails, totalAmount])

    // ── Build payload ─────────────────────────────────────────────
    const buildPayload = useCallback(() => {
        const toISO = (d) => (d ? `${d}T00:00:00` : null)

        return {
            receiptMasterId: header.receiptMasterId || undefined,
            voucherNo: header.voucherNo || 'V002',
            voucherType: 'Receipt Voucher',
            suffixPrefixId: header.suffixPrefixId || 1,
            voucherCode: header.voucherCode,
            date: toISO(header.date),
            ledgerId: header.ledgerId,
            narration: header.narration,
            totalAmount: totalAmount,
            userId: userData?.id || 'admin',
            employeeId: header.employeeId || 1,
            costCentreId: header.costCentreId || 1,
            ReferenceNo: header.ReferenceNo,
            ReferenceDate: toISO(header.ReferenceDate),
            postedStatus: header.postedStatus,
            postedBy: userData?.id || 'admin',
            postedDate: toISO(header.postedDate || header.date),
            vanExecutiveId: header.vanExecutiveId || '',
            branchId: header.branchId || 1,
            CreatedUser: userData?.id || 'admin',
            exchangeRate: parseFloat(header.exchangeRate) || 1.0,
            exchangeDate: toISO(header.exchangeDate),
            receiptDetails: receiptDetails.map((row, i) => ({
                receiptDetailsId: row.receiptDetailsId || undefined,
                SlNo: i + 1,
                ledgerId: row.ledgerId,
                amount: parseFloat(row.amount) || 0,
                Narration: row.Narration,
                chequeNo: row.chequeNo || '',
                chequeDate: row.chequeDate ? toISO(row.chequeDate) : null,
                currencyConversionId: row.currencyConversionId || 1,
            })),
        }
    }, [header, receiptDetails, totalAmount, userData])

    // ── Save / Update ─────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        if (!validate()) return

        setLoading(true)

        try {
            const payload = buildPayload()

            if (isEditMode) {
                await axiosInstance.post(
                    `update-sales-receipt/${receiptMasterId}`,
                    payload
                )
            } else {
                await axiosInstance.post('save-sales-receipt', payload)
            }
            showToast.success(
                isEditMode
                    ? 'Receipt Voucher updated successfully'
                    : 'Receipt Voucher created successfully'
            )

            if (isEditMode) {
                navigate('/accounts/transactions/receipt/list', {
                    state: { menus },
                })
            } else {
                handleReset()
            }
        } catch (err) {
            console.error('Save failed:', err)
            setErrors((prev) => ({
                ...prev,
                submit:
                    err?.response?.data?.message ||
                    'Save failed. Please try again.',
            }))
        } finally {
            setLoading(false)
        }
    }, [validate, buildPayload, isEditMode, receiptMasterId, navigate, menus])

    // ── Reset ─────────────────────────────────────────────────────
    const handleReset = useCallback(() => {
        if (isEditMode) {
            fetchEditData()
        } else {
            setHeader(defaultHeader)
            setReceiptDetails([
                { ...emptyReceiptDetail, SlNo: 1 },
                { ...emptyReceiptDetail, SlNo: 2 },
            ])
            setErrors({})
        }
    }, [isEditMode, fetchEditData])

    const handleNavigateToList = () => {
        navigate('/accounts/transactions/receipt/list', {
            state: { menus },
        })
    }

    // ── Option maps passed to children ───────────────────────────
    const dropdownOptions = {
        ledgerOptions,
        ledgerLoading,
        cashBankLedgerOptions,
        cashBankLedgerLoading,
        costCentreOptions,
        branchOptions,
        currencyOptions,
        suffixPrefixOptions,
        postedStatusOptions,
    }

    if (!permFetched || permLoading) {
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  )
}

if (!canView) return <NoAccess message={message.view} />

    // ── Loading state for edit data ──────────────────────────────
    if (editDataLoading) {
        return (
            <div className="min-h-screen overflow-auto">
                <Navbar
                    menus={menus}
                    pageTitle={t('apps.accounts')}
                    appIcon={appData?.icon}
                    subTitle={t('menus.accounts.receipt') || 'Receipt Voucher'}
                    actionButtons={[]}
                />
                <Loading />
            </div>
        )
    }

    return (
        <div className="min-h-screen overflow-auto">
            <Navbar
                menus={menus}
                pageTitle={t('apps.accounts')}
                appIcon={appData?.icon}
                subTitle={
                    isEditMode
                        ? `${t('menus.accounts.receipt') || 'Receipt Voucher'} - Edit #${header.voucherNo || receiptMasterId}`
                        : t('menus.accounts.receipt') || 'Receipt Voucher'
                }
                actionButtons={[
                  
                    {
                        label: t('common.actions.reset') || 'Reset',
                        onClick: handleReset,
                        disabled: loading,
                        variant: 'outline',
                        icon: (
                            <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M4 4v5h.582m15.356 
                                       2A8.001 8.001 0 004.582 
                                       9m0 0H9m11 11v-5h-.581m0 
                                       0a8.003 8.003 0 
                                       01-15.357-2m15.357 
                                       2H15"
                                />
                            </svg>
                        ),
                    },
                    {
    label: loading
        ? isEditMode
            ? 'Updating...'
            : 'Saving...'
        : isEditMode
          ? t('common.actions.update') || 'Update'
          : t('common.actions.save') || 'Save',
    onClick: handleSave,
    disabled: loading || (isEditMode ? !canEdit : !canAdd),
    variant: 'primary',
                        icon: loading ? (
                            <svg
                                className="animate-spin h-4 w-4"
                                viewBox="0 0 24 24"
                                fill="none"
                            >
                                <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                />
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 
                                       018-8V0C5.373 0 0 
                                       5.373 0 12h4z"
                                />
                            </svg>
                        ) : (
                            <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        ),
                    },
                ]}
            />

            <div className="p-1">
                {/* ── Global error ─────────────────────────────────── */}
                {errors.submit && (
                    <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-600">
                            {errors.submit}
                        </p>
                    </div>
                )}

                {errors.totalAmount && (
                    <div
                        className="mb-4 p-4 bg-amber-50 border border-amber-200 
                                    rounded-lg flex items-center gap-2"
                    >
                        <svg
                            className="w-5 h-5 text-amber-500 flex-shrink-0"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                        >
                            <path
                                fillRule="evenodd"
                                d="M8.257 3.099c.765-1.36 2.722-1.36 
                                   3.486 0l5.58 9.92c.75 1.334-.213 
                                   2.98-1.742 2.98H4.42c-1.53 
                                   0-2.493-1.646-1.743-2.98l5.58-9.92zM11 
                                   13a1 1 0 11-2 0 1 1 0 012 
                                   0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 
                                   0V6a1 1 0 00-1-1z"
                                clipRule="evenodd"
                            />
                        </svg>
                        <p className="text-sm text-amber-700">
                            {errors.totalAmount}
                        </p>
                    </div>
                )}

                {/* ── Header Section ───────────────────────────────── */}
                <ReceiptVoucherHeader
                    header={header}
                    onChange={handleHeaderChange}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    isEditMode={isEditMode}
                />

                {/* ── Grid Section ─────────────────────────────────── */}
                <ReceiptVoucherGrid
                    receiptDetails={receiptDetails}
                    onReceiptDetailChange={handleReceiptDetailChange}
                    onAddReceiptRow={addReceiptDetailRow}
                    onRemoveReceiptRow={removeReceiptDetailRow}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    totalAmount={totalAmount}
                />
            </div>
        </div>
    )
}

export default ReceiptVoucherForm