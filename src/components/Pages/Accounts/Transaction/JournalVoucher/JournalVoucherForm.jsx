import React, { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import apps from '../../../../../utils/menuData'
import Navbar from '../../../../Common/Navbar'
import JournalVoucherHeader from './JournalVoucherHeader'
import JournalVoucherGrid from './JournalVoucherGrid'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Loading from '../../../../Common/Loading'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

// ── Default row templates ──────────────────────────────────────────
const emptyJournalDetail = {
    ledgerId: '',
    debit: 0,
    credit: 0,
    currencyConversionId: '',
    lineIndex: 0,
    Narration: '',
    RefNo: '',
    costCentreId: '',
    branchId: 1,
}

const emptyPartyDetail = {
    date: '',
    ledgerId: '',
    againstVoucherType: '',
    againstvoucherNo: '',
    referenceType: '',
    debit: 0,
    credit: 0,
    creditPeriod: 0,
    currencyConversionId: '',
    referenceNo: '',
    BillAmount: 0,
}

// ── Default header state ───────────────────────────────────────────
const defaultHeader = {
    journalMasterId: '',
    voucherType: 'Journal Voucher',
    voucherNo: '',
    suffixPrefixId: '',
    voucherCode: '',
    date: new Date().toISOString().split('T')[0],
    narration: '',
    totalAmount: 0,
    costCentreId: '',
    referenceNo: '',
    referenceDate: new Date().toISOString().split('T')[0],
    postedStatus: 'Draft',
    postedBy: '',
    postedDate: '',
    branchId: 1,
    yearId: 1,
    createdUser: '',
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
    { label: 'JV-2026', value: 1 },
    { label: 'JV-2025', value: 2 },
]

const voucherTypeOptions = [
    { label: 'Sales Invoice', value: 'Sales Invoice' },
    { label: 'Purchase Invoice', value: 'Purchase Invoice' },
    { label: 'Receipt Voucher', value: 'Receipt Voucher' },
    { label: 'Payment Voucher', value: 'Payment Voucher' },
]

const referenceTypeOptions = [
    { label: 'Against Invoice', value: 'Against Invoice' },
    { label: 'On Account', value: 'On Account' },
    { label: 'Advance', value: 'Advance' },
]

const postedStatusOptions = [
    { label: 'Draft', value: 'Draft' },
    { label: 'Posted', value: 'Posted' },
    { label: 'Cancelled', value: 'Cancelled' },
]

const JournalVoucherForm = () => {
    const { userData } = useSelector((state) => state.auth)

    const location = useLocation()
    const navigate = useNavigate()
    const { journalMasterId } = useParams()
    const { menus = [] } = location.state || {}
    const { t } = useTranslation()
    const appData = apps.find((a) => a.url === '/accounts')
    const { canAdd, canEdit, canDelete, canPost, canView, loading: permLoading, fetched: permFetched, message } = usePermission('journal')

    // Check if editing based on useParams
    const isEditMode = Boolean(journalMasterId)

    // ── State ──────────────────────────────────────────────────────
    const [header, setHeader] = useState(defaultHeader)
    const [journalDetails, setJournalDetails] = useState([
        { ...emptyJournalDetail, lineIndex: 1 },
        { ...emptyJournalDetail, lineIndex: 2 },
    ])
    const [partyDetails, setPartyDetails] = useState([])
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)
    const [editDataLoading, setEditDataLoading] = useState(false)
    const [activeTab, setActiveTab] = useState('journal')
    const [voucherCode, setVoucherCode] = useState('');
    const [voucherNoGenarating, setVoucherNumberGenarating] = useState(false);

    // ── Ledger options from API ────────────────────────────────────
    const [ledgerOptions, setLedgerOptions] = useState([])
    const [ledgerLoading, setLedgerLoading] = useState(false)


    const genarateReciptVoucherNo = useCallback(async (branchId, yearId) => {
        setVoucherNumberGenarating(true)
        try {
            const response = await axiosInstance.get(`get-generated-voucherNo?voucherType=Journal Voucher&branchId=${branchId}&yearId=${yearId}`);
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

    // ── Fetch ledgers from API ─────────────────────────────────────
    const fetchLedgers = useCallback(async (branchId) => {
        setLedgerLoading(true)
        try {
            const res = await axiosInstance.get(
                            `all-account-ledgers/${branchId}`
                        )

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

    // ── Fetch ledgers on mount and when branchId changes ───────────
    useEffect(() => {
        const branchId = header.branchId || 1
        fetchLedgers(branchId)
    }, [header.branchId, fetchLedgers])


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
        // Handle "2026-03-30 00:00:00" or "2026-03-30T00:00:00" formats
        return dateStr.split('T')[0].split(' ')[0]
    }, [])

    // ── Fetch edit data from API using journalMasterId ────────────
    const fetchEditData = useCallback(async () => {
        if (!journalMasterId) return

        setEditDataLoading(true)
        try {
            const res = await axiosInstance.get(
                `get-journal-voucher-byId/${journalMasterId}`
            )

            const editData = res.data

            // ── Populate header ───────────────────────────────────
            setHeader({
                journalMasterId: editData.JournalMasterId || '',
                voucherNo: editData.voucherNo || '',
                suffixPrefixId: editData.suffixPrefixId || '',
                voucherCode: editData.JournalNo || '',
                date: formatDate(editData.date),
                narration: editData.narration || '',
                totalAmount: parseFloat(editData.totalAmount) || 0,
                costCentreId: editData.costCentreId || '',
                referenceNo: editData.ReferenceNo || '',
                referenceDate: formatDate(editData.ReferenceDate),
                postedStatus: editData.postedStatus || 'Draft',
                postedBy: editData.postedBy || '',
                postedDate: formatDate(editData.postedDate),
                branchId: editData.branchId || 1,
                createdUser: editData.CreatedUser || '',
                exchangeRate: 1.0,
                exchangeDate: formatDate(editData.date),
            })

            // ── Populate journal details ──────────────────────────
            if (editData.journalDetails?.length) {
                const mappedJournalDetails = editData.journalDetails.map(
                    (detail, index) => ({
                        journalDetailsId: detail.JournalDetailsId || '',
                        journalMasterId: detail.JournalMasterId || '',
                        ledgerId: detail.ledgerId || '',
                        ledgerName: detail.ledgerName || '',
                        debit: parseFloat(detail.debit) || 0,
                        credit: parseFloat(detail.credit) || 0,
                        currencyConversionId:
                            detail.currencyConversionId || 1,
                        exchangeRate:
                            parseFloat(detail.exchangeRate) || 1.0,
                        exchangeDate: formatDate(detail.exchangeDate),
                        lineIndex: detail.lineIndex || index + 1,
                        Narration: detail.Narration || '',
                        RefNo: detail.RefNo || '',
                        costCentreId: detail.costCentreId || '',
                        costCentreName: detail.costCentreName || '',
                        branchId: detail.branchId || 1,
                    })
                )
                setJournalDetails(mappedJournalDetails)
            }

            // ── Populate party details if available ───────────────
            if (editData.partyDetails?.length) {
                const mappedPartyDetails = editData.partyDetails.map(
                    (detail) => ({
                        date: formatDate(detail.date),
                        ledgerId: detail.ledgerId || '',
                        againstVoucherType:
                            detail.againstVoucherType || '',
                        againstvoucherNo:
                            detail.againstvoucherNo || '',
                        referenceType: detail.referenceType || '',
                        debit: parseFloat(detail.debit) || 0,
                        credit: parseFloat(detail.credit) || 0,
                        creditPeriod:
                            parseInt(detail.creditPeriod) || 0,
                        currencyConversionId:
                            detail.currencyConversionId || 1,
                        referenceNo: detail.referenceNo || '',
                        BillAmount:
                            parseFloat(detail.BillAmount) || 0,
                    })
                )
                setPartyDetails(mappedPartyDetails)
            }

        } catch (err) {
            console.error('Failed to fetch journal voucher:', err)
            showToast.error(
                err?.response?.data?.message ||
                    'Failed to load Journal Voucher data'
            )
        } finally {
            setEditDataLoading(false)
        }
    }, [journalMasterId, formatDate, navigate, menus])

    // ── Trigger fetch on mount when in edit mode ──────────────────
    useEffect(() => {
        if (isEditMode) {
            fetchEditData()
        }
    }, [isEditMode, fetchEditData])

    // ── Derived totals ────────────────────────────────────────────
    const totalDebit = journalDetails.reduce(
        (sum, r) => sum + (parseFloat(r.debit) || 0),
        0
    )
    const totalCredit = journalDetails.reduce(
        (sum, r) => sum + (parseFloat(r.credit) || 0),
        0
    )
    const difference = Math.abs(totalDebit - totalCredit)

    // ── Header change handler ─────────────────────────────────────
    const handleHeaderChange = useCallback((field, value) => {
        setHeader((prev) => ({ ...prev, [field]: value }))
        setErrors((prev) => ({ ...prev, [field]: '' }))
    }, [])

    // ── Journal Details handlers ──────────────────────────────────
    const handleJournalDetailChange = useCallback((index, field, value) => {
        setJournalDetails((prev) => {
            const updated = [...prev]
            updated[index] = { ...updated[index], [field]: value }

            if (field === 'debit' && parseFloat(value) > 0) {
                updated[index].credit = 0
            }
            if (field === 'credit' && parseFloat(value) > 0) {
                updated[index].debit = 0
            }

            return updated
        })
        setErrors((prev) => ({ ...prev, [`jd_${index}_${field}`]: '' }))
    }, [])

    const addJournalDetailRow = useCallback(() => {
        setJournalDetails((prev) => [
            ...prev,
            {
                ...emptyJournalDetail,
                lineIndex: prev.length + 1,
            },
        ])
    }, [])

    const removeJournalDetailRow = useCallback(
        (index) => {
            if (journalDetails.length <= 2) return
            setJournalDetails((prev) =>
                prev
                    .filter((_, i) => i !== index)
                    .map((row, i) => ({ ...row, lineIndex: i + 1 }))
            )
        },
        [journalDetails.length]
    )

    // ── Party Details handlers ────────────────────────────────────
    const handlePartyDetailChange = useCallback((index, field, value) => {
        setPartyDetails((prev) => {
            const updated = [...prev]
            updated[index] = { ...updated[index], [field]: value }
            return updated
        })
        setErrors((prev) => ({ ...prev, [`pd_${index}_${field}`]: '' }))
    }, [])

    const addPartyDetailRow = useCallback(() => {
        setPartyDetails((prev) => [
            ...prev,
            {
                ...emptyPartyDetail,
                date: header.date,
            },
        ])
    }, [header.date])

    const removePartyDetailRow = useCallback((index) => {
        setPartyDetails((prev) => prev.filter((_, i) => i !== index))
    }, [])

    // ── Validation ────────────────────────────────────────────────
    const validate = useCallback(() => {
        const newErrors = {}

        if (!header.date) newErrors.date = 'Date is required'
        if (!header.voucherCode)
            newErrors.voucherCode = 'Voucher code is required'

        journalDetails.forEach((row, i) => {
            if (!row.ledgerId)
                newErrors[`jd_${i}_ledgerId`] = 'Ledger is required'
            if (
                (parseFloat(row.debit) || 0) === 0 &&
                (parseFloat(row.credit) || 0) === 0
            ) {
                newErrors[`jd_${i}_amount`] = 'Enter debit or credit'
            }
        })

        if (difference > 0.01) {
            newErrors.balance = 'Total Debit must equal Total Credit'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [header, journalDetails, difference])

    // ── Build payload ─────────────────────────────────────────────
    const buildPayload = useCallback(() => {
        const toISO = (d) => (d ? `${d}T00:00:00` : null)

        return {
            journalMasterId: header.journalMasterId || undefined,
            voucherType: 'Journal Voucher',
            voucherNo: header.voucherNo || 0,
            suffixPrefixId: header.suffixPrefixId || 1,
            voucherCode: header.voucherCode,
            date: toISO(header.date),
            narration: header.narration,
            totalAmount: totalDebit,
            costCentreId: header.costCentreId || 1,
            referenceNo: header.referenceNo,
            referenceDate: toISO(header.referenceDate),
            postedStatus: header.postedStatus,
            postedBy: userData?.id,
            postedDate: toISO(header.postedDate || header.date),
            branchId: 1,
            createdUser: userData?.id,
            exchangeRate: parseFloat(header.exchangeRate) || 1.0,
            exchangeDate: toISO(header.exchangeDate),
            journalDetails: journalDetails.map((row, i) => ({
                journalDetailsId: row.journalDetailsId || undefined,
                ledgerId: row.ledgerId,
                debit: parseFloat(row.debit) || 0,
                credit: parseFloat(row.credit) || 0,
                currencyConversionId: row.currencyConversionId || 1,
                lineIndex: i + 1,
                Narration: row.Narration,
                RefNo: row.RefNo,
                costCentreId:
                    row.costCentreId || header.costCentreId || 1,
                branchId: row.branchId || header.branchId,
            })),
            partyDetails: partyDetails.map((row) => ({
                date: toISO(row.date || header.date),
                ledgerId: row.ledgerId,
                againstVoucherType: row.againstVoucherType,
                againstvoucherNo: row.againstvoucherNo,
                referenceType: row.referenceType,
                debit: parseFloat(row.debit) || 0,
                credit: parseFloat(row.credit) || 0,
                creditPeriod: parseInt(row.creditPeriod) || 0,
                currencyConversionId: row.currencyConversionId || 1,
                referenceNo: row.referenceNo,
                BillAmount: parseFloat(row.BillAmount) || 0,
            })),
        }
    }, [header, journalDetails, partyDetails, totalDebit, userData])

    // ── Save / Update ─────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        if (!validate()) return

        setLoading(true)

        try {
            const payload = buildPayload()

            if (isEditMode) {
                await axiosInstance.post(
                    `update-journal-voucher/${journalMasterId}`,
                    payload
                )
            } else {
                await axiosInstance.post('save-journal-voucher', payload)
            }
            showToast.success(
                isEditMode
                    ? 'Journal Voucher updated successfully'
                    : 'Journal Voucher created successfully'
            )

            if (isEditMode) {
                navigate('/accounts/transactions/journal/list', {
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
    }, [validate, buildPayload, isEditMode, journalMasterId, navigate, menus])

    // ── Reset ─────────────────────────────────────────────────────
    const handleReset = useCallback(() => {
        if (isEditMode) {
            // Re-fetch original data in edit mode
            fetchEditData()
        } else {
            setHeader(defaultHeader)
            setJournalDetails([
                { ...emptyJournalDetail, lineIndex: 1 },
                { ...emptyJournalDetail, lineIndex: 2 },
            ])
            setPartyDetails([])
            setErrors({})
            setActiveTab('journal')
        }
    }, [isEditMode, fetchEditData])

    const handleNavigateToList = () => {
        navigate('/accounts/transactions/journal/list', {
            state: { menus },
        })
    }

    // ── Option maps passed to children ───────────────────────────
    const dropdownOptions = {
        ledgerOptions,
        ledgerLoading,
        costCentreOptions,
        branchOptions,
        currencyOptions,
        suffixPrefixOptions,
        voucherTypeOptions,
        referenceTypeOptions,
        postedStatusOptions,
    }

    // ── Loading state for edit data ──────────────────────────────
    if (!permFetched || permLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        )
    }

    if (!canView) return <NoAccess message={message.view} />

    if (editDataLoading) {
        return (
            <div className="min-h-screen overflow-auto">
                <Navbar
                    menus={menus}
                    pageTitle={t('apps.accounts')}
                    appIcon={appData?.icon}
                    subTitle={t('menus.accounts.journal')}
                    actionButtons={[]}
                />
               <Loading/>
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
                        ? `${t('menus.accounts.journal')} - Edit #${header.voucherNo || journalMasterId}`
                        : t('menus.accounts.journal')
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

                {errors.balance && (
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
                            {errors.balance}
                        </p>
                    </div>
                )}

                {/* ── Header Section ───────────────────────────────── */}
                <JournalVoucherHeader
                    header={header}
                    onChange={handleHeaderChange}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    isEditMode={isEditMode}
                />

                {/* ── Grid Section ─────────────────────────────────── */}
                <JournalVoucherGrid
                    journalDetails={journalDetails}
                    onJournalDetailChange={handleJournalDetailChange}
                    onAddJournalRow={addJournalDetailRow}
                    onRemoveJournalRow={removeJournalDetailRow}
                    partyDetails={partyDetails}
                    onPartyDetailChange={handlePartyDetailChange}
                    onAddPartyRow={addPartyDetailRow}
                    onRemovePartyRow={removePartyDetailRow}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    totalDebit={totalDebit}
                    totalCredit={totalCredit}
                    difference={difference}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                />
            </div>
        </div>
    )
}

export default JournalVoucherForm