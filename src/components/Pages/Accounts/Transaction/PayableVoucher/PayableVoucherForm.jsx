import React, { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import apps from '../../../../../utils/menuData'
import Navbar from '../../../../Common/Navbar'
import PayableVoucherHeader from './PayableVoucherHeader'
import PayableVoucherGrid from './PayableVoucherGrid'
import axiosInstance from '../../../../../utils/axiosConfig'
import { showToast } from '../../../../../utils/toast'
import { useSelector } from 'react-redux'
import Loading from '../../../../Common/Loading'
import usePermission from '../../../../../hooks/usePermission'
import NoAccess from '../../../../Common/NoAccess'

// ── Default payable detail row template ────────────────────────────
const emptyPayableDetail = {
    SlNo: 0,
    ledgerId: '',
    grossAmount: 0,
    discountPercentage: 0,
    netAmount: 0,
    taxId: '',
    taxType: 'GST',
    taxAmount: 0,
    amount: 0,
    Narration: '',
    chequeNo: '',
    chequeDate: null,
    lineIndex: 0,
}

// ── Default header state ───────────────────────────────────────────
const defaultHeader = {
    payableMasterId: '',
    voucherNo: '',
    voucherCode: '',
    date: new Date().toISOString().split('T')[0],
    ledgerId: '',
    partyName: '',
    partyAddress: '',
    partyPhone: '',
    partyVatNo: '',
    narration: '',
    totalTax: 0,
    totalAmount: 0,
    costCentreId: '',
    ReferenceNo: '',
    ReferenceDate: new Date().toISOString().split('T')[0],
    paymentMode: 'Cash',
    CashLedgerId: '',
    CashRefNo: '',
    CashAmount: 0,
    BankLedgerId: '',
    BankRefNo: '',
    BankAmount: 0,
    BillBalanceAmount: 0,
    taxType: 'GST',
    currencyConversionId: 1,
    exchangeRate: 1.0,
    exchangeDate: new Date().toISOString().split('T')[0],
    employeeId: '',
    postedStatus: 'Draft',
    postedBy: '',
    postedDate: '',
    branchId: 1,
    yearId: 1,
    CreatedUser: '',
    vatLedgerId: '',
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

const postedStatusOptions = [
    { label: 'Draft', value: 'Draft' },
    { label: 'Posted', value: 'Yes' },
    { label: 'Cancelled', value: 'Cancelled' },
]

const paymentModeOptions = [
    { label: 'Cash', value: 'Cash' },
    { label: 'Bank', value: 'Bank' },
    { label: 'Both', value: 'Both' },
]

const taxTypeOptions = [
    { label: 'GST', value: 'GST' },
    { label: 'VAT', value: 'VAT' },
    { label: 'None', value: 'None' },
]

const PayableVoucherForm = () => {
    const { userData } = useSelector((state) => state.auth)
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1);

    const location = useLocation()
    const navigate = useNavigate()
    const { payableMasterId } = useParams()
    const { menus = [] } = location.state || {}
    const { t } = useTranslation()
    const appData = apps.find((a) => a.url === '/accounts')
    const { canAdd, canEdit, canDelete, canPost, canView, loading: permLoading, fetched: permFetched, message } = usePermission('payable')

    // Check if editing based on useParams
    const isEditMode = Boolean(payableMasterId)

    // ── State ──────────────────────────────────────────────────────
    const [header, setHeader] = useState(defaultHeader)
    const [payableDetails, setPayableDetails] = useState([
        { ...emptyPayableDetail, SlNo: 1, lineIndex: 1 },
        { ...emptyPayableDetail, SlNo: 2, lineIndex: 2 },
    ])
    const [errors, setErrors] = useState({})
    const [loading, setLoading] = useState(false)
    const [editDataLoading, setEditDataLoading] = useState(false)
    const [voucherCode, setVoucherCode] = useState('')
    const [voucherNoGenerating, setVoucherNumberGenerating] = useState(false)

    // ── Ledger options from API ────────────────────────────────────
    const [ledgerOptions, setLedgerOptions] = useState([])
    const [ledgerLoading, setLedgerLoading] = useState(false)

    // ── Cash/Bank ledger options ─────────────────────────────────
    const [cashBankLedgerOptions, setCashBankLedgerOptions] = useState([])
    const [cashBankLedgerLoading, setCashBankLedgerLoading] = useState(false)

    // ── Tax options ─────────────────────────────────────────────
    const [taxOptions, setTaxOptions] = useState([])
    const [taxLoading, setTaxLoading] = useState(false)

    // ── Employee options ─────────────────────────────────────────
    const [employeeOptions, setEmployeeOptions] = useState([])
    const [employeeLoading, setEmployeeLoading] = useState(false)

    const generatePayableVoucherNo = useCallback(
        async (branchId, yearId) => {
            setVoucherNumberGenerating(true)
            try {
                const response = await axiosInstance.get(
                    `get-generated-voucherNo?voucherType=Payable Voucher&branchId=${branchId}&yearId=${yearId}`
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

    // ── Fetch ledgers from API (for detail rows) ───────────────────
    const fetchLedgers = useCallback(async (branchId) => {
        setLedgerLoading(true)
        try {
            const res = await axiosInstance.post('bank-account-ledgers', {
                group_ids: [5, 8], // Adjust as needed
                branchId: branchId,
            })

            const options = (res.data?.data || res.data || []).map((ledger) => ({
                label: ledger.ledgerName || ledger.name || ledger.label,
                value: ledger.ledgerId || ledger.id || ledger.value,
            }))

            setLedgerOptions(options)
        } catch (err) {
            console.error('Failed to fetch ledgers:', err)
            showToast.error('Failed to load ledger accounts')
            setLedgerOptions([])
        } finally {
            setLedgerLoading(false)
        }
    }, [])

    // ── Fetch cash/bank ledgers ───────────────────────
    const fetchCashBankLedgers = useCallback(async (branchId) => {
        setCashBankLedgerLoading(true)
        try {
            const res = await axiosInstance.post('account-ledgers', {
                group_ids: [5, 6],
                branchId: branchId,
            })

            const options = (res.data?.data || res.data || []).map((ledger) => ({
                label: ledger.ledgerName || ledger.name || ledger.label,
                value: ledger.ledgerId || ledger.id || ledger.value,
            }))

            setCashBankLedgerOptions(options)
        } catch (err) {
            console.error('Failed to fetch cash/bank ledgers:', err)
            setCashBankLedgerOptions([])
        } finally {
            setCashBankLedgerLoading(false)
        }
    }, [])

    // ── Fetch tax options ───────────────────────
    const fetchTaxOptions = useCallback(async () => {
        setTaxLoading(true)
        try {
            const res = await axiosInstance.get('/tax-list')
            const options = (res.data?.data || res.data || []).map((tax) => ({
                label: `${tax.taxName} (${tax.taxPercentage}%)`,
                value: tax.taxId || tax.id,
                percentage: tax.taxPercentage,
            }))
            setTaxOptions(options)
        } catch (err) {
            console.error('Failed to fetch tax options:', err)
            setTaxOptions([])
        } finally {
            setTaxLoading(false)
        }
    }, [])

    // ── Fetch employee options ───────────────────────
    const fetchEmployeeOptions = useCallback(async () => {
        setEmployeeLoading(true)
        try {
            const res = await axiosInstance.post('/employees', {
                              branchId: branchId,
                              userId: null,
                            })
            const options = (res.data?.data || res.data || []).map((emp) => ({
                label: emp.employeeName || emp.name,
                value: emp.employeeId || emp.id,
            }))
            setEmployeeOptions(options)
        } catch (err) {
            console.error('Failed to fetch employee options:', err)
            setEmployeeOptions([])
        } finally {
            setEmployeeLoading(false)
        }
    }, [])

    // ── Fetch all dropdowns on mount ───────────
    useEffect(() => {
        const branchId = header.branchId || 1
        fetchLedgers(branchId)
        fetchCashBankLedgers(branchId)
        fetchTaxOptions()
        fetchEmployeeOptions()
    }, [
        header.branchId,
        fetchLedgers,
        fetchCashBankLedgers,
        fetchTaxOptions,
        fetchEmployeeOptions,
    ])

    useEffect(() => {
        if (!isEditMode) {
            const branchId = header.branchId || 1
            const yearId = header.yearId || 1
            generatePayableVoucherNo(branchId, yearId)
        }
    }, [isEditMode, generatePayableVoucherNo, header.branchId, header.yearId])

    // ── Helper to format date string ──────────────────────────────
    const formatDate = useCallback((dateStr) => {
        if (!dateStr) return ''
        return dateStr.split('T')[0].split(' ')[0]
    }, [])

    // ── Fetch edit data from API using payableMasterId ────────────
    const fetchEditData = useCallback(async () => {
        if (!payableMasterId) return

        setEditDataLoading(true)
        try {
            const res = await axiosInstance.get(
                `get-payable-voucher-byId/${payableMasterId}`
            )

            const editData = res.data
            console.log(editData);
            

            // ── Populate header ───────────────────────────────────
            setHeader({
                payableMasterId:
                    editData.PayableMasterId || editData.payableMasterId || '',
                voucherNo: editData.voucherNo || '',
                voucherCode: editData.voucherCode || editData.PayableNo || '',
                date: formatDate(editData.date),
                ledgerId: editData.ledgerId || '',
                partyName: editData.partyName || '',
                partyAddress: editData.partyAddress || '',
                partyPhone: editData.partyPhone || '',
                partyVatNo: editData.partyVatNo || '',
                narration: editData.narration || '',
                totalTax: parseFloat(editData.totalTax) || 0,
                totalAmount: parseFloat(editData.totalAmount) || 0,
                costCentreId: editData.costCentreId || '',
                ReferenceNo: editData.ReferenceNo || editData.referenceNo || '',
                ReferenceDate: formatDate(
                    editData.ReferenceDate || editData.referenceDate
                ),
                paymentMode: editData.paymentMode || 'Cash',
                CashLedgerId: editData.CashLedgerId || '',
                CashRefNo: editData.CashRefNo || '',
                CashAmount: parseFloat(editData.CashAmount) || 0,
                BankLedgerId: editData.BankLedgerId || '',
                BankRefNo: editData.BankRefNo || '',
                BankAmount: parseFloat(editData.BankAmount) || 0,
                BillBalanceAmount: parseFloat(editData.BillBalanceAmount) || 0,
                taxType: editData.taxType || 'GST',
                currencyConversionId: editData.currencyConversionId || 1,
                exchangeRate: parseFloat(editData.exchangeRate) || 1.0,
                exchangeDate: formatDate(editData.exchangeDate || editData.date),
                employeeId: editData.employeeId || 1,
                postedStatus: editData.postedStatus || 'Draft',
                postedBy: editData.postedBy || '',
                postedDate: formatDate(editData.postedDate),
                branchId: editData.branchId || 1,
                yearId: editData.yearId || 1,
                CreatedUser: editData.CreatedUser || editData.createdUser || '',
                vatLedgerId: editData.vatLedgerId || '',
            })

            // ── Populate payable details ──────────────────────────
            if (editData.payableDetails?.length) {
                const mappedPayableDetails = editData.payableDetails.map(
                    (detail, index) => ({
                        payableDetailsId:
                            detail.PayableDetailsId ||
                            detail.payableDetailsId ||
                            '',
                        payableMasterId:
                            detail.PayableMasterId || detail.payableMasterId || '',
                        SlNo: detail.SlNo || index + 1,
                        ledgerId: detail.ledgerId || '',
                        ledgerName: detail.ledgerName || '',
                        grossAmount: parseFloat(detail.grossAmount) || 0,
                        discountPercentage:
                            parseFloat(detail.discountPercentage) || 0,
                        netAmount: parseFloat(detail.netAmount) || 0,
                        taxId: detail.taxId || '',
                        taxType: detail.taxType || 'GST',
                        taxAmount: parseFloat(detail.taxAmount) || 0,
                        amount: parseFloat(detail.amount) || 0,
                        Narration: detail.Narration || detail.narration || '',
                        chequeNo: detail.chequeNo || '',
                        chequeDate: formatDate(detail.chequeDate),
                        lineIndex: detail.lineIndex || index + 1,
                    })
                )
                setPayableDetails(mappedPayableDetails)
            }
        } catch (err) {
            console.error('Failed to fetch payable voucher:', err)
            showToast.error(
                err?.response?.data?.message ||
                    'Failed to load Payable Voucher data'
            )
        } finally {
            setEditDataLoading(false)
        }
    }, [payableMasterId, formatDate])

    // ── Trigger fetch on mount when in edit mode ──────────────────
    useEffect(() => {
        if (isEditMode) {
            fetchEditData()
        }
    }, [isEditMode, fetchEditData])

    // ── Derived totals ─────────────────────────────────────────────
    const totalTax = payableDetails.reduce(
        (sum, r) => sum + (parseFloat(r.taxAmount) || 0),
        0
    )
    const totalAmount = payableDetails.reduce(
        (sum, r) => sum + (parseFloat(r.amount) || 0),
        0
    )

    // Calculate bill balance
    const billBalance =
        totalAmount -
        (parseFloat(header.CashAmount) || 0) -
        (parseFloat(header.BankAmount) || 0)

    // Update bill balance in header
    useEffect(() => {
        setHeader((prev) => ({ ...prev, BillBalanceAmount: billBalance }))
    }, [billBalance])

    // ── Header change handler ─────────────────────────────────────
    const handleHeaderChange = useCallback((field, value) => {
        setHeader((prev) => ({ ...prev, [field]: value }))
        setErrors((prev) => ({ ...prev, [field]: '' }))
    }, [])

    // ── Payable Details handlers ──────────────────────────────────
    const handlePayableDetailChange = useCallback((index, field, value) => {
        setPayableDetails((prev) => {
            const updated = [...prev]
            const row = { ...updated[index], [field]: value }

            // Auto-calculate netAmount when grossAmount or discountPercentage changes
            if (field === 'grossAmount' || field === 'discountPercentage') {
                const gross = parseFloat(row.grossAmount) || 0
                const discount = parseFloat(row.discountPercentage) || 0
                row.netAmount = gross - (gross * discount) / 100
            }

            // Auto-calculate taxAmount when netAmount or taxId changes
            if (field === 'netAmount' || field === 'taxId') {
                const net = parseFloat(row.netAmount) || 0
                const taxInfo = taxOptions.find((t) => t.value === row.taxId)
                const taxPercent = parseFloat(taxInfo?.percentage) || 0
                row.taxAmount = (net * taxPercent) / 100
            }

            // Calculate final amount
            const net = parseFloat(row.netAmount) || 0
            const tax = parseFloat(row.taxAmount) || 0
            row.amount = net + tax

            updated[index] = row
            return updated
        })
        setErrors((prev) => ({
            ...prev,
            [`pd_${index}_${field}`]: '',
        }))
    }, [taxOptions])

    const addPayableDetailRow = useCallback(() => {
        setPayableDetails((prev) => [
            ...prev,
            {
                ...emptyPayableDetail,
                SlNo: prev.length + 1,
                lineIndex: prev.length + 1,
            },
        ])
    }, [])

    const removePayableDetailRow = useCallback(
        (index) => {
            if (payableDetails.length <= 1) return
            setPayableDetails((prev) =>
                prev
                    .filter((_, i) => i !== index)
                    .map((row, i) => ({
                        ...row,
                        SlNo: i + 1,
                        lineIndex: i + 1,
                    }))
            )
        },
        [payableDetails.length]
    )

    // ── Validation ────────────────────────────────────────────────
    const validate = useCallback(() => {
        const newErrors = {}

        if (!header.date) newErrors.date = 'Date is required'
        if (!header.voucherCode)
            newErrors.voucherCode = 'Voucher code is required'
        if (!header.ledgerId) newErrors.ledgerId = 'Ledger account is required'
        if (!header.partyName) newErrors.partyName = 'Party name is required'

        // Payment mode validation
        if (header.paymentMode === 'Cash' || header.paymentMode === 'Both') {
            if (!header.CashLedgerId)
                newErrors.CashLedgerId = 'Cash ledger is required'
            if ((parseFloat(header.CashAmount) || 0) <= 0)
                newErrors.CashAmount = 'Cash amount is required'
        }

        if (header.paymentMode === 'Bank' || header.paymentMode === 'Both') {
            if (!header.BankLedgerId)
                newErrors.BankLedgerId = 'Bank ledger is required'
            if ((parseFloat(header.BankAmount) || 0) <= 0)
                newErrors.BankAmount = 'Bank amount is required'
        }

        payableDetails.forEach((row, i) => {
            if (!row.ledgerId)
                newErrors[`pd_${i}_ledgerId`] = 'Ledger is required'
            if ((parseFloat(row.grossAmount) || 0) === 0) {
                newErrors[`pd_${i}_grossAmount`] = 'Gross amount is required'
            }
        })

        if (totalAmount <= 0) {
            newErrors.totalAmount = 'Total amount must be greater than zero'
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }, [header, payableDetails, totalAmount])

    // ── Build payload ─────────────────────────────────────────────
    const buildPayload = useCallback(() => {
        const toISO = (d) => (d ? `${d}T00:00:00` : null)

        return {
            payableMasterId: header.payableMasterId || undefined,
            voucherType: 'Payable Voucher',
            voucherNo: header.voucherNo || 'V002',
            voucherCode: header.voucherCode,
            date: toISO(header.date),
            ledgerId: header.ledgerId,
            partyName: header.partyName,
            partyAddress: header.partyAddress,
            partyPhone: header.partyPhone,
            partyVatNo: header.partyVatNo,
            narration: header.narration,
            totalTax: totalTax,
            totalAmount: totalAmount,
            costCentreId: header.costCentreId || 1,
            ReferenceNo: header.ReferenceNo,
            ReferenceDate: toISO(header.ReferenceDate),
            paymentMode: header.paymentMode,
            CashLedgerId: header.CashLedgerId || null,
            CashRefNo: header.CashRefNo,
            CashAmount: parseFloat(header.CashAmount) || 0,
            BankLedgerId: header.BankLedgerId || null,
            BankRefNo: header.BankRefNo,
            BankAmount: parseFloat(header.BankAmount) || 0,
            BillBalanceAmount: billBalance,
            taxType: header.taxType,
            currencyConversionId: header.currencyConversionId || 1,
            exchangeRate: parseFloat(header.exchangeRate) || 1.0,
            exchangeDate: toISO(header.exchangeDate),
            employeeId: header.employeeId || 1,
            postedStatus: header.postedStatus,
            postedBy: userData?.id || 1,
            postedDate: toISO(header.postedDate || header.date),
            branchId: header.branchId || 1,
            yearId: header.yearId || 1,
            CreatedUser: isEditMode ? undefined : userData?.id || 1,
            ModifiedUser: isEditMode ? userData?.id || 1 : undefined,
            vatLedgerId: header.vatLedgerId || null,
            payableDetails: payableDetails.map((row, i) => ({
                payableDetailsId: row.payableDetailsId || undefined,
                ledgerId: row.ledgerId,
                grossAmount: parseFloat(row.grossAmount) || 0,
                discountPercentage: parseFloat(row.discountPercentage) || 0,
                netAmount: parseFloat(row.netAmount) || 0,
                taxId: row.taxId || null,
                taxType: row.taxType,
                taxAmount: parseFloat(row.taxAmount) || 0,
                amount: parseFloat(row.amount) || 0,
                Narration: row.Narration || '',
                chequeNo: row.chequeNo || '',
                chequeDate: row.chequeDate ? toISO(row.chequeDate) : null,
                lineIndex: i + 1,
            })),
        }
    }, [header, payableDetails, totalAmount, totalTax, billBalance, userData, isEditMode])

    // ── Save / Update ─────────────────────────────────────────────
    const handleSave = useCallback(async () => {
        if (!validate()) return

        setLoading(true)

        try {
            const payload = buildPayload()

            if (isEditMode) {
                await axiosInstance.post(
                    `update-payable-voucher/${payableMasterId}`,
                    payload
                )
            } else {
                await axiosInstance.post('save-payable-voucher', payload)
            }
            showToast.success(
                isEditMode
                    ? 'Payable Voucher updated successfully'
                    : 'Payable Voucher created successfully'
            )

            if (isEditMode) {
                navigate('/accounts/transactions/payable/list', {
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
    }, [validate, buildPayload, isEditMode, payableMasterId, navigate, menus])

    // ── Reset ─────────────────────────────────────────────────────
    const handleReset = useCallback(() => {
        if (isEditMode) {
            fetchEditData()
        } else {
            setHeader(defaultHeader)
            setPayableDetails([
                { ...emptyPayableDetail, SlNo: 1, lineIndex: 1 },
                { ...emptyPayableDetail, SlNo: 2, lineIndex: 2 },
            ])
            setErrors({})
        }
    }, [isEditMode, fetchEditData])

    // ── Option maps passed to children ───────────────────────────
    const dropdownOptions = {
        ledgerOptions,
        ledgerLoading,
        cashBankLedgerOptions,
        cashBankLedgerLoading,
        taxOptions,
        taxLoading,
        employeeOptions,
        employeeLoading,
        costCentreOptions,
        branchOptions,
        currencyOptions,
        postedStatusOptions,
        paymentModeOptions,
        taxTypeOptions,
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
                    subTitle={t('menus.accounts.payable') || 'Payable Voucher'}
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
                        ? `${t('menus.accounts.payable') || 'Payable Voucher'} - Edit #${header.voucherNo || payableMasterId}`
                        : t('menus.accounts.payable') || 'Payable Voucher'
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
                <PayableVoucherHeader
                    header={header}
                    onChange={handleHeaderChange}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    isEditMode={isEditMode}
                    billBalance={billBalance}
                />

                {/* ── Grid Section ─────────────────────────────────── */}
                <PayableVoucherGrid
                    payableDetails={payableDetails}
                    onPayableDetailChange={handlePayableDetailChange}
                    onAddPayableRow={addPayableDetailRow}
                    onRemovePayableRow={removePayableDetailRow}
                    errors={errors}
                    dropdownOptions={dropdownOptions}
                    totalTax={totalTax}
                    totalAmount={totalAmount}
                />
            </div>
        </div>
    )
}

export default PayableVoucherForm