import React, { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import apps from '../../../../../utils/menuData'
import Navbar from '../../../../Common/Navbar'
import ContraVoucherGrid from './ContraVoucherGrid'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Loading from '../../../../Common/Loading'
import ContraVoucherFormHeader from './ContraVoucherFormHeader'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

// ── Default contra detail row template ────────────────────────────
const emptyContraDetail = {
    SlNo: 0,
    ledgerId: '',
    amount: 0,
    chequeNo: '',
    chequeDate: null,
    lineIndex: 0,
}

// ── Default header state ───────────────────────────────────────────
const defaultHeader = {
    contraMasterId: '',
    voucherNo: '',
    voucherCode: '',
    date: new Date().toISOString().split('T')[0],
    ledgerId: '',
    type: 'Deposit', // Deposit or Withdrawal
    narration: '',
    totalAmount: 0,
    costCentreId: '',
    postedStatus: 'Draft',
    postedBy: '',
    postedDate: '',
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

const postedStatusOptions = [
    { label: 'Draft', value: 'Draft' },
    { label: 'Posted', value: 'Posted' },
    { label: 'Cancelled', value: 'Cancelled' },
]

const typeOptions = [
    { label: 'Deposit', value: 'Deposit' },
    { label: 'Withdrawal', value: 'Withdrawal' },
]

const ContraVoucherForm = () => {
    const { userData } = useSelector((state) => state.auth)

    const location = useLocation()
    const navigate = useNavigate()
    const { contraMasterId } = useParams()
    const { menus = [] } = location.state || {}
    const { t } = useTranslation()
    const appData = apps.find((a) => a.url === '/accounts')
    const { canAdd, canEdit, canDelete, canPost, canView, loading: permLoading, fetched: permFetched, message } = usePermission('contra')

    // Check if editing based on useParams
    const isEditMode = Boolean(contraMasterId)

    // ── State ──────────────────────────────────────────────────────
    const [header, setHeader] = useState(defaultHeader)
    const [contraDetails, setContraDetails] = useState([
        { ...emptyContraDetail, SlNo: 1, lineIndex: 1 },
        { ...emptyContraDetail, SlNo: 2, lineIndex: 2 },
    ])
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)
    const [editDataLoading, setEditDataLoading] = useState(false)
    const [voucherCode, setVoucherCode] = useState('')
    const [voucherNoGenerating, setVoucherNumberGenerating] = useState(false)

    // ── Cash/Bank ledger options ─────────────────────────────────
    const [cashBankLedgerOptions, setCashBankLedgerOptions] = useState([])
    const [cashBankLedgerLoading, setCashBankLedgerLoading] = useState(false)

    const generateContraVoucherNo = useCallback(
        async (branchId, yearId) => {
            setVoucherNumberGenerating(true)
            try {
                const response = await axiosInstance.get(
                    `get-generated-voucherNo?voucherType=Contra Voucher&branchId=${branchId}&yearId=${yearId}`
                )
                const code = response.voucherCode
                setVoucherCode(code)

                if (!isEditMode) {
                    setHeader((prev) => ({ ...prev, voucherCode: code }))
                }
            } catch (error) {
                console.error(error)
            } finally {
                setVoucherNumberGenerating(false)
            }
        },
        [isEditMode]
    )

    // ── Fetch cash/bank ledgers (for both header and details) ───────────────────────
    const fetchCashBankLedgers = useCallback(async (branchId) => {
        setCashBankLedgerLoading(true)
        try {
            const res = await axiosInstance.post('/account-ledgers', {
                group_ids: [5, 6], // Cash and Bank groups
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
        fetchCashBankLedgers(branchId)
    }, [header.branchId, fetchCashBankLedgers])

    useEffect(() => {
        if (!isEditMode) {
            const branchId = header.branchId || 1
            const yearId = header.yearId || 1
            generateContraVoucherNo(branchId, yearId)
        }
    }, [isEditMode, generateContraVoucherNo, header.branchId, header.yearId])

    // ── Helper to format date string ──────────────────────────────
    const formatDate = useCallback((dateStr) => {
        if (!dateStr) return ''
        return dateStr.split('T')[0].split(' ')[0]
    }, [])

    // ── Fetch edit data from API using contraMasterId ────────────
    const fetchEditData = useCallback(async () => {
        if (!contraMasterId) return

        setEditDataLoading(true)
        try {
            const res = await axiosInstance.get(
                `get-contra-voucher-byId/${contraMasterId}`
            )

            const editData = res.data
            

            // ── Populate header ───────────────────────────────────
            setHeader({
                contraMasterId:
                    editData.ContraMasterId || editData.contraMasterId || '',
                voucherNo: editData.voucherNo || '',
                voucherCode: editData.contraNo || editData.ContraNo || '',
                date: formatDate(editData.date),
                ledgerId: editData.ledgerId || '',
                type: editData.type || 'Deposit',
                narration: editData.narration || '',
                totalAmount: parseFloat(editData.totalAmount) || 0,
                costCentreId: editData.costCentreId || '',
                postedStatus: editData.postedStatus || 'Draft',
                postedBy: editData.postedBy || '',
                postedDate: formatDate(editData.postedDate),
                branchId: editData.branchId || 1,
                yearId: editData.yearId || 1,
                CreatedUser: editData.CreatedUser || editData.createdUser || '',
                exchangeRate: parseFloat(editData.exchangeRate) || 1.0,
                exchangeDate: formatDate(editData.exchangeDate || editData.date),
            })

            // ── Populate contra details ──────────────────────────
            if (editData.contraDetails?.length) {
                const mappedContraDetails = editData.contraDetails.map(
                    (detail, index) => ({
                        contraDetailsId:
                            detail.ContraDetailsId || detail.contraDetailsId || '',
                        contraMasterId:
                            detail.ContraMasterId || detail.contraMasterId || '',
                        SlNo: detail.SlNo || index + 1,
                        ledgerId: detail.ledgerId || '',
                        ledgerName: detail.ledgerName || '',
                        amount: parseFloat(detail.amount) || 0,
                        chequeNo: detail.chequeNo || '',
                        chequeDate: formatDate(detail.chequeDate),
                        lineIndex: detail.lineIndex || index + 1,
                    })
                )
                setContraDetails(mappedContraDetails)
            }
        } catch (err) {
            console.error('Failed to fetch contra voucher:', err)
            showToast.error(
                err?.response?.data?.message ||
                    'Failed to load Contra Voucher data'
            )
        } finally {
            setEditDataLoading(false)
        }
    }, [contraMasterId, formatDate])

    // ── Trigger fetch on mount when in edit mode ──────────────────
    useEffect(() => {
        if (isEditMode) {
            fetchEditData()
        }
    }, [isEditMode, fetchEditData])

    // ── Derived total ─────────────────────────────────────────────
    const totalAmount = contraDetails.reduce(
        (sum, r) => sum + (parseFloat(r.amount) || 0),
        0
    )

    // ── Header change handler ─────────────────────────────────────
    const handleHeaderChange = useCallback((field, value) => {
        setHeader((prev) => ({ ...prev, [field]: value }))
        setErrors((prev) => ({ ...prev, [field]: '' }))
    }, [])

    // ── Contra Details handlers ──────────────────────────────────
    const handleContraDetailChange = useCallback((index, field, value) => {
        setContraDetails((prev) => {
            const updated = [...prev]
            updated[index] = { ...updated[index], [field]: value }
            return updated
        })
        setErrors((prev) => ({
            ...prev,
            [`cd_${index}_${field}`]: '',
        }))
    }, [])

    const addContraDetailRow = useCallback(() => {
        setContraDetails((prev) => [
            ...prev,
            {
                ...emptyContraDetail,
                SlNo: prev.length + 1,
                lineIndex: prev.length + 1,
            },
        ])
    }, [])

    const removeContraDetailRow = useCallback(
        (index) => {
            if (contraDetails.length <= 1) return
            setContraDetails((prev) =>
                prev
                    .filter((_, i) => i !== index)
                    .map((row, i) => ({
                        ...row,
                        SlNo: i + 1,
                        lineIndex: i + 1,
                    }))
            )
        },
        [contraDetails.length]
    )

    // ── Validation ────────────────────────────────────────────────
    const validate = useCallback(() => {
        const newErrors = {}

        if (!header.date) newErrors.date = 'Date is required'
        if (!header.voucherCode)
            newErrors.voucherCode = 'Voucher code is required'
        if (!header.ledgerId) newErrors.ledgerId = 'Cash/Bank account is required'
        if (!header.type) newErrors.type = 'Type is required'

        contraDetails.forEach((row, i) => {
            if (!row.ledgerId)
                newErrors[`cd_${i}_ledgerId`] = 'Ledger is required'
            if ((parseFloat(row.amount) || 0) === 0) {
                newErrors[`cd_${i}_amount`] = 'Amount is required'
            }
        })

        if (totalAmount <= 0) {
            newErrors.totalAmount = 'Total amount must be greater than zero'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [header, contraDetails, totalAmount])

    // ── Build payload ─────────────────────────────────────────────
    const buildPayload = useCallback(() => {
        const toISO = (d) => (d ? `${d}T00:00:00` : null)

        return {
            contraMasterId: header.contraMasterId || undefined,
            voucherType: 'Contra Voucher',
            voucherNo: header.voucherNo || 'V002',
            voucherCode: header.voucherCode,
            date: toISO(header.date),
            ledgerId: header.ledgerId,
            type: header.type,
            narration: header.narration,
            totalAmount: totalAmount,
            costCentreId: header.costCentreId || 1,
            postedStatus: header.postedStatus,
            postedBy: userData?.id || 'admin',
            postedDate: toISO(header.postedDate || header.date),
            branchId: header.branchId || 1,
            yearId: header.yearId || 1,
            CreatedUser: isEditMode ? undefined : userData?.id || 'admin',
            ModifiedUser: isEditMode ? userData?.id || 'admin' : undefined,
            exchangeRate: parseFloat(header.exchangeRate) || 1.0,
            exchangeDate: toISO(header.exchangeDate),
            contraDetails: contraDetails.map((row, i) => ({
                contraDetailsId: row.contraDetailsId || undefined,
                ledgerId: row.ledgerId,
                amount: parseFloat(row.amount) || 0,
                chequeNo: row.chequeNo || '',
                chequeDate: row.chequeDate ? toISO(row.chequeDate) : null,
                lineIndex: i + 1,
            })),
        }
    }, [header, contraDetails, totalAmount, userData, isEditMode])

    // ── Save / Update ─────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        if (!validate()) return

        setLoading(true)

        try {
            const payload = buildPayload()

            if (isEditMode) {
                await axiosInstance.post(
                    `update-contra-voucher/${contraMasterId}`,
                    payload
                )
            } else {
                await axiosInstance.post('save-contra-voucher', payload)
            }
            showToast.success(
                isEditMode
                    ? 'Contra Voucher updated successfully'
                    : 'Contra Voucher created successfully'
            )

            if (isEditMode) {
                navigate('/accounts/transactions/contra/list', {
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
    }, [validate, buildPayload, isEditMode, contraMasterId, navigate, menus])

    // ── Reset ─────────────────────────────────────────────────────
    const handleReset = useCallback(() => {
        if (isEditMode) {
            fetchEditData()
        } else {
            setHeader(defaultHeader)
            setContraDetails([
                { ...emptyContraDetail, SlNo: 1, lineIndex: 1 },
                { ...emptyContraDetail, SlNo: 2, lineIndex: 2 },
            ])
            setErrors({})
        }
    }, [isEditMode, fetchEditData])

    // ── Option maps passed to children ───────────────────────────
    const dropdownOptions = {
        cashBankLedgerOptions,
        cashBankLedgerLoading,
        costCentreOptions,
        branchOptions,
        postedStatusOptions,
        typeOptions,
    }

    // ── Loading state for permission and view ──────────────────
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
                    subTitle={t('menus.accounts.contra') || 'Contra Voucher'}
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
                        ? `${t('menus.accounts.contra') || 'Contra Voucher'} - Edit #${header.voucherNo || contraMasterId}`
                        : t('menus.accounts.contra') || 'Contra Voucher'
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
                                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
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
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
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
                        <p className="text-sm text-red-600">{errors.submit}</p>
                    </div>
                )}

                {errors.totalAmount && (
                    <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-center gap-2">
                        <svg
                            className="w-5 h-5 text-amber-500 flex-shrink-0"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                        >
                            <path
                                fillRule="evenodd"
                                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                clipRule="evenodd"
                            />
                        </svg>
                        <p className="text-sm text-amber-700">
                            {errors.totalAmount}
                        </p>
                    </div>
                )}

                {/* ── Header Section ───────────────────────────────── */}
                <ContraVoucherFormHeader
                    header={header}
                    onChange={handleHeaderChange}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    isEditMode={isEditMode}
                />

                {/* ── Grid Section ─────────────────────────────────── */}
                <ContraVoucherGrid
                    contraDetails={contraDetails}
                    onContraDetailChange={handleContraDetailChange}
                    onAddContraRow={addContraDetailRow}
                    onRemoveContraRow={removeContraDetailRow}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    totalAmount={totalAmount}
                />
            </div>
        </div>
    )
}

export default ContraVoucherForm