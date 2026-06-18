import React, { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import apps from '../../../../../utils/menuData'
import Navbar from '../../../../Common/Navbar'
import PaymentVoucherHeader from './PaymentVoucherHeader'
import PaymentVoucherGrid from './PaymentVoucherGrid'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Loading from '../../../../Common/Loading'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

// ── Default payment detail row template ────────────────────────────
const emptyPaymentDetail = {
    SlNo: 0,
    ledgerId: '',
    amount: 0,
    Narration: '',
    chequeNo: '',
    chequeDate: null,
    currencyConversionId: 1,
    lineIndex: 0,
}

// ── Default party detail row template ──────────────────────────────
const emptyPartyDetail = {
    date: new Date().toISOString().split('T')[0],
    againstVoucherType: '',
    againstvoucherNo: '',
    referenceType: '',
    Amount: 0,
    creditPeriod: 0,
    currencyConversionId: 1,
    referenceNo: '',
    BillAmount: 0,
}

// ── Default header state ───────────────────────────────────────────
const defaultHeader = {
    paymentMasterId: '',
    voucherNo: '',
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
    { label: 'PV-2026', value: 1 },
    { label: 'PV-2025', value: 2 },
]

const postedStatusOptions = [
    { label: 'Draft', value: 'Draft' },
    { label: 'Posted', value: 'Posted' },
    { label: 'Cancelled', value: 'Cancelled' },
]

const againstVoucherTypeOptions = [
    { label: 'Sales Invoice', value: 'Sales Invoice' },
    { label: 'Purchase Invoice', value: 'Purchase Invoice' },
    { label: 'Journal Voucher', value: 'Journal Voucher' },
    { label: 'Debit Note', value: 'Debit Note' },
    { label: 'Credit Note', value: 'Credit Note' },
]

const referenceTypeOptions = [
    { label: 'Against Invoice', value: 'Against Invoice' },
    { label: 'Advance', value: 'Advance' },
    { label: 'On Account', value: 'On Account' },
    { label: 'New Reference', value: 'New Reference' },
]

const PaymentVoucherForm = () => {
    const { userData } = useSelector((state) => state.auth)

    const location = useLocation()
    const navigate = useNavigate()
    const { paymentMasterId } = useParams()
    const { menus = [] } = location.state || {}
    const { t } = useTranslation()
    const appData = apps.find((a) => a.url === '/accounts')

    const { canAdd, canEdit, canView, message, loading: permLoading, fetched: permFetched } = usePermission('payment')

    // Check if editing based on useParams
    const isEditMode = Boolean(paymentMasterId)

    // ── State ──────────────────────────────────────────────────────
    const [header, setHeader] = useState(defaultHeader)
    const [paymentDetails, setPaymentDetails] = useState([
        { ...emptyPaymentDetail, SlNo: 1, lineIndex: 1 },
        { ...emptyPaymentDetail, SlNo: 2, lineIndex: 2 },
    ])
    const [partyDetails, setPartyDetails] = useState([])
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
            const response = await axiosInstance.get(`get-generated-voucherNo?voucherType=Payment Voucher&branchId=${branchId}&yearId=${yearId}`);
            // ('Generated Voucher code:', response);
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

    // ── Fetch edit data from API using paymentMasterId ────────────
    const fetchEditData = useCallback(async () => {
        if (!paymentMasterId) return

        setEditDataLoading(true)
        try {
            const res = await axiosInstance.get(
                `get-payment-voucher-byId/${paymentMasterId}`
            )

            const editData = res.data

            // ── Populate header ───────────────────────────────────
            setHeader({
                paymentMasterId:
                    editData.PaymentMasterId ||
                    editData.paymentMasterId ||
                    '',
                voucherNo: editData.voucherNo || '',
                suffixPrefixId: editData.suffixPrefixId || '',
                voucherCode:
                    editData.voucherCode || editData.PaymentNo || '',
                date: formatDate(editData.date),
                ledgerId: editData.ledgerId || '',
                narration: editData.narration || '',
                totalAmount: parseFloat(editData.totalAmount) || 0,
                userId: editData.userId || '',
                employeeId: editData.employeeId || 1,
                costCentreId: editData.costCentreId || '',
                ReferenceNo:
                    editData.ReferenceNo || editData.referenceNo || '',
                ReferenceDate: formatDate(
                    editData.ReferenceDate || editData.referenceDate
                ),
                postedStatus: editData.postedStatus || 'Draft',
                postedBy: editData.postedBy || '',
                postedDate: formatDate(editData.postedDate),
                vanExecutiveId: editData.vanExecutiveId || '',
                branchId: editData.branchId || 1,
                CreatedUser:
                    editData.CreatedUser || editData.createdUser || '',
                exchangeRate: parseFloat(editData.exchangeRate) || 1.0,
                exchangeDate: formatDate(
                    editData.exchangeDate || editData.date
                ),
            })

            // ── Populate payment details ──────────────────────────
            if (editData.paymentDetails?.length) {
                const mappedPaymentDetails = editData.paymentDetails.map(
                    (detail, index) => ({
                        paymentDetailsId:
                            detail.PaymentDetailsId ||
                            detail.paymentDetailsId ||
                            '',
                        paymentMasterId:
                            detail.PaymentMasterId ||
                            detail.paymentMasterId ||
                            '',
                        SlNo: detail.SlNo || index + 1,
                        ledgerId: detail.ledgerId || '',
                        ledgerName: detail.ledgerName || '',
                        amount: parseFloat(detail.amount) || 0,
                        Narration:
                            detail.Narration || detail.narration || '',
                        chequeNo: detail.chequeNo || '',
                        chequeDate: formatDate(detail.chequeDate),
                        currencyConversionId:
                            detail.currencyConversionId || 1,
                        lineIndex: detail.lineIndex || index + 1,
                    })
                )
                setPaymentDetails(mappedPaymentDetails)
            }

            // ── Populate party details ────────────────────────────
            if (editData.partyDetails?.length) {
                const mappedPartyDetails = editData.partyDetails.map(
                    (party, index) => ({
                        partyDetailsId:
                            party.PartyDetailsId ||
                            party.partyDetailsId ||
                            '',
                        date: formatDate(party.date),
                        againstVoucherType:
                            party.againstVoucherType || '',
                        againstvoucherNo:
                            party.againstvoucherNo || '',
                        referenceType: party.referenceType || '',
                        Amount: parseFloat(party.Amount || party.amount) || 0,
                        creditPeriod:
                            parseInt(party.creditPeriod) || 0,
                        currencyConversionId:
                            party.currencyConversionId || 1,
                        referenceNo: party.referenceNo || '',
                        BillAmount:
                            parseFloat(
                                party.BillAmount || party.billAmount
                            ) || 0,
                    })
                )
                setPartyDetails(mappedPartyDetails)
            }
        } catch (err) {
            console.error('Failed to fetch payment voucher:', err)
            showToast.error(
                err?.response?.data?.message ||
                    'Failed to load Payment Voucher data'
            )
        } finally {
            setEditDataLoading(false)
        }
    }, [paymentMasterId, formatDate])

    // ── Trigger fetch on mount when in edit mode ──────────────────
    useEffect(() => {
        if (isEditMode) {
            fetchEditData()
        }
    }, [isEditMode, fetchEditData])

    // ── Derived total ─────────────────────────────────────────────
    const totalAmount = paymentDetails.reduce(
        (sum, r) => sum + (parseFloat(r.amount) || 0),
        0
    )

    // ── Header change handler ─────────────────────────────────────
    const handleHeaderChange = useCallback((field, value) => {
        setHeader((prev) => ({ ...prev, [field]: value }))
        setErrors((prev) => ({ ...prev, [field]: '' }))
    }, [])

    // ── Payment Details handlers ──────────────────────────────────
    const handlePaymentDetailChange = useCallback(
        (index, field, value) => {
            setPaymentDetails((prev) => {
                const updated = [...prev]
                updated[index] = { ...updated[index], [field]: value }
                return updated
            })
            setErrors((prev) => ({
                ...prev,
                [`pd_${index}_${field}`]: '',
            }))
        },
        []
    )

    const addPaymentDetailRow = useCallback(() => {
        setPaymentDetails((prev) => [
            ...prev,
            {
                ...emptyPaymentDetail,
                SlNo: prev.length + 1,
                lineIndex: prev.length + 1,
            },
        ])
    }, [])

    const removePaymentDetailRow = useCallback(
        (index) => {
            if (paymentDetails.length <= 1) return
            setPaymentDetails((prev) =>
                prev
                    .filter((_, i) => i !== index)
                    .map((row, i) => ({
                        ...row,
                        SlNo: i + 1,
                        lineIndex: i + 1,
                    }))
            )
        },
        [paymentDetails.length]
    )

    // ── Party Details handlers ────────────────────────────────────
    const handlePartyDetailChange = useCallback(
        (index, field, value) => {
            setPartyDetails((prev) => {
                const updated = [...prev]
                updated[index] = { ...updated[index], [field]: value }
                return updated
            })
            setErrors((prev) => ({
                ...prev,
                [`party_${index}_${field}`]: '',
            }))
        },
        []
    )

    const addPartyDetailRow = useCallback(() => {
        setPartyDetails((prev) => [
            ...prev,
            {
                ...emptyPartyDetail,
                date: header.date || new Date().toISOString().split('T')[0],
            },
        ])
    }, [header.date])

    const removePartyDetailRow = useCallback(
        (index) => {
            if (partyDetails.length <= 0) return
            setPartyDetails((prev) =>
                prev.filter((_, i) => i !== index)
            )
        },
        [partyDetails.length]
    )

    // ── Validation ────────────────────────────────────────────────
    const validate = useCallback(() => {
        const newErrors = {}

        if (!header.date) newErrors.date = 'Date is required'
        if (!header.voucherCode)
            newErrors.voucherCode = 'Voucher code is required'
        if (!header.ledgerId)
            newErrors.ledgerId = 'Cash/Bank account is required'

        paymentDetails.forEach((row, i) => {
            if (!row.ledgerId)
                newErrors[`pd_${i}_ledgerId`] = 'Ledger is required'
            if ((parseFloat(row.amount) || 0) === 0) {
                newErrors[`pd_${i}_amount`] = 'Amount is required'
            }
        })

        partyDetails.forEach((row, i) => {
            if ((parseFloat(row.Amount) || 0) === 0) {
                newErrors[`party_${i}_Amount`] = 'Amount is required'
            }
        })

        if (totalAmount <= 0) {
            newErrors.totalAmount =
                'Total amount must be greater than zero'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [header, paymentDetails, partyDetails, totalAmount])

    // ── Build payload ─────────────────────────────────────────────
    const buildPayload = useCallback(() => {
        const toISO = (d) => (d ? `${d}T00:00:00` : null)

        return {
            paymentMasterId: header.paymentMasterId || undefined,
            voucherNo: header.voucherNo || 'V002',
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
            paymentDetails: paymentDetails.map((row, i) => ({
                paymentDetailsId: row.paymentDetailsId || undefined,
                ledgerId: row.ledgerId,
                amount: parseFloat(row.amount) || 0,
                currencyConversionId: row.currencyConversionId || 1,
                chequeNo: row.chequeNo || '',
                chequeDate: row.chequeDate
                    ? toISO(row.chequeDate)
                    : null,
                lineIndex: i + 1,
                narration: row.Narration || '',
            })),
            partyDetails: partyDetails.map((row) => ({
                partyDetailsId: row.partyDetailsId || undefined,
                date: toISO(row.date),
                againstVoucherType: row.againstVoucherType || '',
                againstvoucherNo: row.againstvoucherNo || '',
                referenceType: row.referenceType || '',
                Amount: parseFloat(row.Amount) || 0,
                creditPeriod: parseInt(row.creditPeriod) || 0,
                currencyConversionId: row.currencyConversionId || 1,
                referenceNo: row.referenceNo || '',
                BillAmount: parseFloat(row.BillAmount) || 0,
            })),
        }
    }, [header, paymentDetails, partyDetails, totalAmount, userData])

    // ── Save / Update ─────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        if (!validate()) return

        setLoading(true)

        try {
            const payload = buildPayload()

            if (isEditMode) {
                await axiosInstance.post(
                    `update-payment-voucher/${paymentMasterId}`,
                    payload
                )
            } else {
                await axiosInstance.post('save-payment-voucher', payload)
            }
            showToast.success(
                isEditMode
                    ? 'Payment Voucher updated successfully'
                    : 'Payment Voucher created successfully'
            )

            if (isEditMode) {
                navigate('/accounts/transactions/payment/list', {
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
    }, [
        validate,
        buildPayload,
        isEditMode,
        paymentMasterId,
        navigate,
        menus,
    ])

    // ── Reset ─────────────────────────────────────────────────────
    const handleReset = useCallback(() => {
        if (isEditMode) {
            fetchEditData()
        } else {
            setHeader(defaultHeader)
            setPaymentDetails([
                { ...emptyPaymentDetail, SlNo: 1, lineIndex: 1 },
                { ...emptyPaymentDetail, SlNo: 2, lineIndex: 2 },
            ])
            setPartyDetails([])
            setErrors({})
        }
    }, [isEditMode, fetchEditData])

    const handleNavigateToList = () => {
        navigate('/accounts/transactions/payment/list', {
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
        againstVoucherTypeOptions,
        referenceTypeOptions,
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
                    subTitle={
                        t('menus.accounts.payment') || 'Payment Voucher'
                    }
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
                        ? `${t('menus.accounts.payment') || 'Payment Voucher'} - Edit #${header.voucherNo || paymentMasterId}`
                        : t('menus.accounts.payment') ||
                          'Payment Voucher'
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
                <PaymentVoucherHeader
                    header={header}
                    onChange={handleHeaderChange}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    isEditMode={isEditMode}
                />

                {/* ── Grid Section ─────────────────────────────────── */}
                <PaymentVoucherGrid
                    paymentDetails={paymentDetails}
                    onPaymentDetailChange={handlePaymentDetailChange}
                    onAddPaymentRow={addPaymentDetailRow}
                    onRemovePaymentRow={removePaymentDetailRow}
                    partyDetails={partyDetails}
                    onPartyDetailChange={handlePartyDetailChange}
                    onAddPartyRow={addPartyDetailRow}
                    onRemovePartyRow={removePartyDetailRow}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    totalAmount={totalAmount}
                />
            </div>
        </div>
    )
}

export default PaymentVoucherForm