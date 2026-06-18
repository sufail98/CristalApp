import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector, useDispatch } from 'react-redux'
import { FaSave, FaTimes, FaPrint, FaTrash, FaEraser } from 'react-icons/fa'
import apps from '../../../../utils/menuData'
import Navbar from '../../../Common/Navbar'
import LeftPanel from './LeftPanel'
import RightPanel from './RightPanel'
import StudentSelectionModal from './StudentSelectionModal'
import FeeReminderModal from './FeeReminderModal'
import axiosInstance from '../../../../utils/axiosConfig'
import { showToast } from '../../../../utils/toast'
import { fetchAccYears } from '../../../../redux/slice/accYearSlice'
import { printFeeReceipt } from './Feereceiptprint'
import Swal from 'sweetalert2'
import usePermission from '../../../../hooks/usePermission'
import NoAccess from '../../../Common/NoAccess'


const FeeCollectionForm = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { FeePaymentMasterId } = useParams()
  const dispatch = useDispatch()
  const branchId = useSelector((state) => state.auth.userData?.branchId || 1)
  const userId = useSelector((state) => state.auth.userData?.id)
  const accYearsData = useSelector((state) => state.accYear?.accYears || [])
  const activeYear = accYearsData.find((i) => i.status === true)

  const feesApp = apps.find((app) => app.url === '/fees')
  const menus = feesApp?.menus || []
  const mode = FeePaymentMasterId ? 'edit' : 'add'
  const { canAdd, canEdit, canDelete, canView, message, loading: permLoading, fetched: permFetched } = usePermission('feestype')

  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingStudent, setIsLoadingStudent] = useState(false)
  const [studentData, setStudentData] = useState(null)
  const [feeDetails, setFeeDetails] = useState([])
  const [errors, setErrors] = useState({})
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false)
  const [isReminderModalOpen , setIsReminderModalOpen] = useState(false)
  const [feeReminders, setFeeReminders] = useState([])

  

  const [formData, setFormData] = useState({
    VoucherNo: '',
    InvoiceNo: '',
    suffixPrefixId: '',
    Date: new Date().toISOString().split('T')[0],
    Admno: '',
    AccYear: activeYear?.AccYear || '',
    LedgerId: '',
    TotalFee: 0,
    TotalAmount: 0,
    PaidAmount: 0,
    Balance: 0,
    Discount: 0,
    totalTax: 0,
    totalFloodCess: 0,
    status: true,
    Narration: '',
    FinancialYearId: '',
    Canceled: false,
    postedStatus: '',
    PostedBy: '',
    PostedDate: '',
    branchId: branchId,
    voucherType: "Fee Collection",
    yearId: activeYear?.AccYearId || '',
    CashBank: '',
    ChequeNo: '',
    ChequeDate: new Date().toISOString().split('T')[0],
    PayingAmount: '',
    FineAmount: 0,
    NetAmount: 0,
    PrintAfterSave: true,
    ExportToPDF: false,
    AutoVoucher: true,
  })

  const [dropdownData, setDropdownData] = useState({
    accYears: [],
    ledgers: [],
    cashBankOptions: [],
  })

  useEffect(() => {
    dispatch(fetchAccYears(branchId))
    loadDropdownData()
  }, [dispatch])

  useEffect(() => {
    if (activeYear?.AccYear) {
      setFormData((prev) => ({ ...prev, AccYear: activeYear.AccYear }))
    }
  }, [activeYear?.AccYear])

  useEffect(() => {
    if (accYearsData.length > 0) {
      setDropdownData((prev) => ({
        ...prev,
        accYears: accYearsData.map((item) => ({
          label: item.AccYear || item.name,
          value: item.AccYear || item.AccYearId,
        })),
      }))
    }
  }, [accYearsData])
  const handlePayingAmountKeyDown = (e) => {
    if (e.key !== 'Enter') return
    e.preventDefault()

    const totalPaying = parseFloat(formData.PayingAmount) || 0
    if (totalPaying <= 0) return

    let remaining = totalPaying

    setFeeDetails((prev) => {
      const updated = prev.map((item) => {
        const due = parseFloat(item.DueAmount) || 0

        if (remaining <= 0) {
          // No money left - deselect this row
          return { ...item, selected: false, PaidAmount: 0 }
        }

        if (due <= remaining) {
          // Full due amount fits - select and fully pay
          remaining -= due
          return { ...item, selected: true, PaidAmount: due }
        } else {
          // Partial amount - select and pay whatever remains
          const pay = remaining
          remaining = 0
          return { ...item, selected: true, PaidAmount: pay }
        }
      })

      recalcTotals(updated)
      return updated
    })
  }
  const loadDropdownData = async () => {
    try {
     const [ledgersRes, cashBankRes] = await Promise.all([
  axiosInstance.post('account-ledgers', {
    group_ids: [5, 6, 28, 29],
    branchId: branchId,
    userId: null,
  }).catch(() => ({ data: {} })),
  axiosInstance.post('bank-account-ledgers', {
    group_ids: [5, 8],
    branchId: branchId,
    userId: null,
  }).catch(() => ({ data: {} })),
])

      // ── Extract cash/bank options first ──
      const cashBankItems = cashBankRes?.data?.data || cashBankRes?.data || []
      const cashBankOptions = (Array.isArray(cashBankItems) ? cashBankItems : []).map((item) => ({
        label: item.ledgerName,
        value: item.ledgerId,
      }))


      // ── Set the first option as default CashBank ──
      const defaultCashBank = cashBankOptions.length > 0 ? cashBankOptions[0].value : ''

      setFormData((prev) => ({
        ...prev,
        CashBank: prev.CashBank || defaultCashBank,  // Don't overwrite if already set (edit mode)
      }))

      setDropdownData((prev) => ({
        ...prev,
        ledgers: (ledgersRes?.data?.data || ledgersRes.data || []).map((item) => ({
          label: `${item.ledgerCode} - ${item.ledgerName}`,
          value: item.ledgerId,
        })),
        cashBankOptions,
      }))

      if (FeePaymentMasterId) {
        await fetchFeeCollectionData()
      } else {
        await fetchNextVoucherNo()
      }
    } catch (err) {
      console.error('Error loading dropdown data:', err)
    }
  }

  const fetchNextVoucherNo = async () => {

    try {
      const res = await axiosInstance.get(
        `get-generated-voucherNo?voucherType=Fee Collection&branchId=${branchId}&yearId=1`
      )


      if (res?.voucherNo) {

        setFormData((prev) => ({
          ...prev,
          VoucherNo: res?.voucherNo,
          suffixPrefixId: res?.suffixPrefixId || '',
        }))
      }
    } catch (err) {
      console.error('Failed to generate voucher number:', err)
    }
  }

  const fetchFeeReminders = async (Admno) => {

    try {
       const res = await axiosInstance.post(`student-fee-reminder`, {
        admno: Admno,
      })

      const data = res?.data?.data || res?.data || []
      const reminders = Array.isArray(data) ? data : []

      if (reminders.length > 0) {
        setFeeReminders(reminders)        // ← store the reminders
        setIsReminderModalOpen(true)      // ← open the modal
      }


    } catch (err) {
      console.error('Failed to get fee reminders:', err)
    }

  }

  const fetchFeeCollectionData = async () => {
    try {
      const res = await axiosInstance.get(`get-byid-paymentmaster/${FeePaymentMasterId}`)
      const responseData = res.data
      // Populate student data from response
      if (responseData.studentData && responseData.studentData.length > 0) {
        setStudentData(responseData.studentData[0])
      }
      if (responseData && responseData?.master) {
        // Map master data to formData - explicit field mapping
        setFormData((prev) => ({
          ...prev,
          FeePaymentMasterId: responseData.master.FeePaymentMasterId,
          CashBank: responseData.master.LedgerId,
          VoucherNo: responseData.master.voucherNo,
          InvoiceNo: responseData.master.InvoiceNo,
          suffixPrefixId: responseData.master.suffixPrefixId,
          Date: responseData.master.Date,
          Admno: responseData.master.Admno,
          AccYear: responseData.master.AccYear,
          LedgerId: responseData.master.LedgerId,
          TotalAmount: parseFloat(responseData.master.TotalAmount),
          PaidAmount: parseFloat(responseData.master.PaidAmount),
          Balance: parseFloat(responseData.master.Balance),
          Discount: parseFloat(responseData.master.Discount),
          totalTax: parseFloat(responseData.master.totalTax),
          totalFloodCess: parseFloat(responseData.master.totalFloodCess),
          status: responseData.master.status,
          Narration: responseData.master.Narration,
          FinancialYearId: responseData.master.FinancialYearId,
          Canceled: responseData.master.Canceled,
          postedStatus: responseData.master.postedStatus,
          PostedBy: responseData.master.PostedBy,
          PostedDate: responseData.master.PostedDate,
          branchId: responseData.master.branchId,
          CreatedDate: responseData.master.CreatedDate,
          CreatedUser: responseData.master.CreatedUser,
          ModifedDate: responseData.master.ModifedDate,
          ModifedUser: responseData.master.ModifedUser,
        }))

        // Map details
        if (responseData.details && responseData.details.length > 0) {
          const mappedDetails = responseData.details.map((detail, index) => ({
            FeePaymentDetailsId: detail.FeePaymentDetailsId,
            FeePaymentMasterId: detail.FeePaymentMasterId,
            AccYear: detail.AccYear,
            FeeMonthId: detail.FeeMonthId,
            FeeMonth: detail.FeeMonthName || 'NA', // Placeholder - will be enriched by fetchStudentByAdmno
            LedgerId: detail.LedgerId,
            LedgerName: detail.LedgerName || 'NA', // Placeholder - will be enriched by fetchStudentByAdmno
            DueAmount: parseFloat(detail.DueAmount),
            PaidAmount: parseFloat(detail.PaidAmount),
            PaidStatus: detail.PaidStatus,
            ChequeNo: detail.ChequeNo,
            ChequeDate: detail.ChequeDate,
            UserId: detail.UserId,
            ExtraDate: detail.ExtraDate,
            Extra1: detail.Extra1,
            Extra2: detail.Extra2,
            FeeAmount: parseFloat(detail.FeeAmount),
            taxId: detail.taxId,
            taxType: detail.taxType,
            taxAmount: parseFloat(detail.taxAmount) || 0,
            FloodCess: parseFloat(detail.FloodCess) || 0,
            CreatedDate: detail.CreatedDate,
            CreatedUser: detail.CreatedUser,
            ModifiedDate: detail.ModifiedDate,
            ModifiedUser: detail.ModifiedUser,
            slNo: index + 1,
            selected: true, // Mark as selected since they're loaded from existing record
          }))

          setFeeDetails(mappedDetails)

          // Calculate TotalFee from loaded details
          const totalFee = mappedDetails.reduce((sum, d) => sum + (d.DueAmount || 0), 0)

          // Calculate NetAmount
          const discount = parseFloat(responseData.master.Discount) || 0
          const fineAmount = parseFloat(responseData.master.FineAmount) || 0 || 0
          const netAmount = totalFee - discount + fineAmount

          setFormData((prev) => ({
            ...prev,
            TotalFee: totalFee,
            NetAmount: netAmount,
            FineAmount: fineAmount,
          }))
        }


      }
    } catch (err) {
      console.error('Fetch fee collection failed:', err)
      showToast.error('Failed to load fee collection data')
    }
  }

  const fetchStudentByAdmno = async (admno) => {
    fetchNextVoucherNo()
    setIsLoadingStudent(true)
    try {
      const res = await axiosInstance.post(`student-details-compained`, {
        acc_year: formData.AccYear || activeYear?.AccYear,
        adm_no: admno,
        userId: null,
      })


      const responseData = res.data

      if (responseData && responseData.student_profile && responseData.student_profile.length > 0) {
        // Extract student profile
        const studentProfile = responseData.student_profile[0]
        setStudentData(studentProfile)

        // Get fees for enriching loaded details with FeeMonth and LedgerName
        const fees = responseData.fees || []

        // chexck for fee reminders
        fetchFeeReminders(admno)

        // If we already have loaded details (edit mode), enrich them with FeeMonth and LedgerName
        // Otherwise, use the fetched fees directly

        if (feeDetails && feeDetails.length > 0) {
          // Enrich existing loaded details with FeeMonth and LedgerName from current fees
          const enrichedDetails = feeDetails.map((loadedDetail) => {
            const matchingFee = fees.find((fee) =>
              fee.FeeMonthId === loadedDetail.FeeMonthId && fee.LedgerId === loadedDetail.LedgerId
            )
            return {
              ...loadedDetail,
              FeeMonth: matchingFee?.FeeMonth || loadedDetail.FeeMonth,
              LedgerName: matchingFee?.LedgerName || loadedDetail.LedgerName,
            }
          })
          setFeeDetails(enrichedDetails)
        } else {
          // Fresh load - transform fees as before
          const transformedFees = fees?.map((fee, index) => ({
            FeeMonthId: fee.FeeMonthId,
            FeeMonth: fee.FeeMonth,
            LedgerId: fee.LedgerId,
            LedgerName: fee.LedgerName,
            FeeAmount: parseFloat(fee.Amount) || 0,
            DueAmount: parseFloat(fee.Amount) || 0,
            PaidAmount: parseFloat(fee.PaidAmount) || 0,
            taxId: fee.taxId,
            taxType: fee.taxType,
            taxAmount: parseFloat(fee.taxAmount) || 0,
            FloodCess: parseFloat(fee.FloodCess) || 0,
            Narration: fee.Narration || '',
            fee_type: fee.fee_type,
            FeePaymentDetailsId: fee.FeePaymentDetailsId,
            slNo: index + 1,
            selected: false,
          }))

          setFeeDetails(transformedFees)

          // Calculate TotalFee (sum of all DueAmounts)
          const totalFee = transformedFees.reduce((sum, f) => sum + (f.DueAmount || 0), 0)
          setFormData((prev) => ({
            ...prev,
            TotalFee: totalFee,
            TotalAmount: 0,
            PaidAmount: 0,
            NetAmount: 0,
            Balance: 0,
          }))
        }

        showToast.success('Student details loaded successfully')
      } else {
        showToast.error('Student not found')
        setStudentData(null)
        setFeeDetails([])
      }
    } catch (err) {
      console.error('Fetch student details failed:', err)
      showToast.error('Failed to load student details')
      setStudentData(null)
      setFeeDetails([])
    } finally {
      setIsLoadingStudent(false)
    }
  }



  /* ── Handlers ──────────────────────────────────────────── */

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    let newValue = type === 'checkbox' ? checked : value
    if (name === 'Admno') newValue = newValue.toUpperCase()
    setFormData((prev) => ({ ...prev, [name]: newValue }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleDropdownChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleAdmnoSearch = () => {
    setIsStudentModalOpen(true)
  }

  const handleSelectStudent = (admno) => {
    // Clear the form completely and replace with new student details
    setFormData((prev) => ({
      VoucherNo: '',
      InvoiceNo: '',
      suffixPrefixId: '',
      Date: new Date().toISOString().split('T')[0],
      Admno: admno,
      AccYear: prev.AccYear,
      LedgerId: '',
      TotalFee: 0,
      TotalAmount: 0,
      PaidAmount: 0,
      Balance: 0,
      Discount: 0,
      totalTax: 0,
      totalFloodCess: 0,
      status: true,
      Narration: '',
      FinancialYearId: '',
      Canceled: false,
      postedStatus: '',
      PostedBy: '',
      PostedDate: '',
      branchId: branchId,
      voucherType: "Fee Collection",
      yearId: prev.yearId,
      CashBank: prev.CashBank,
      ChequeNo: '',
      ChequeDate: new Date().toISOString().split('T')[0],
      PayingAmount: '',
      FineAmount: 0,
      NetAmount: 0,
      PrintAfterSave: true,
      ExportToPDF: false,
      AutoVoucher: true,
    }))
    // Clear fee details and student data
    setFeeDetails([])
    setStudentData(null)
    setErrors({})
    // Now fetch the new student's data
    fetchStudentByAdmno(admno)
  }

  const handleAdmnoKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      // If Enter is pressed with an admission number, search for that specific student
      if (formData.Admno) {
        fetchStudentByAdmno(formData.Admno)
      } else {
        // If no admission number entered, open the modal to browse
        setIsStudentModalOpen(true)
      }
    }
  }

  const handleFeeSelect = (index, checked) => {
    setFeeDetails((prev) => {
      const updated = prev.map((item, i) =>
        i === index
          ? {
            ...item,
            selected: checked,
            PaidAmount: checked ? item.DueAmount : 0,
          }
          : item
      )
      recalcTotals(updated)
      return updated
    })
  }

  const handleSelectAll = () => {
    setFeeDetails((prev) => {
      const updated = prev.map((item) => ({
        ...item,
        selected: true,
        PaidAmount: item.DueAmount,
      }))
      recalcTotals(updated)
      return updated
    })
  }

  const handleDeselectAll = () => {
    setFeeDetails((prev) => {
      const updated = prev.map((item) => ({
        ...item,
        selected: false,
        PaidAmount: 0,
      }))
      recalcTotals(updated)
      return updated
    })
  }

  const handlePaidAmountChange = (index, value) => {
    setFeeDetails((prev) => {
      const updated = prev.map((item, i) => {
        if (i !== index) return item
        const newPaid = parseFloat(value) || 0
        const due = parseFloat(item.DueAmount) || 0
        return {
          ...item,
          PaidAmount: value === '' ? '' : Math.min(Math.max(0, newPaid), due),
        }
      })
      recalcTotals(updated)
      return updated
    })
  }
  // Add this next to handlePaidAmountChange in FeeCollectionForm.jsx

  const handleDueAmountChange = (index, value) => {
    setFeeDetails((prev) => {
      const updated = prev.map((item, i) => {
        if (i !== index) return item
        const newDue = parseFloat(value) || 0
        return {
          ...item,
          DueAmount: value === '' ? '' : Math.max(0, newDue),
          PaidAmount: value === '' ? '' : Math.max(0, newDue), // same as Due
        }
      })
      recalcTotals(updated)
      return updated
    })
  }
  const recalcTotals = (details) => {
    // Total Fee - sum of all DueAmounts
    const totalFee = details.reduce((sum, d) => sum + (d.DueAmount || 0), 0)

    // Selected items
    const selectedItems = details.filter((d) => d.selected)

    // Total Amount - sum of selected DueAmounts
    const totalAmount = selectedItems.reduce((sum, d) => sum + (d.DueAmount || 0), 0)

    // Paid Amount - sum of selected PaidAmounts
    const paidAmount = selectedItems.reduce((sum, d) => sum + (d.PaidAmount || 0), 0)

    // Tax and other totals
    const totalTax = selectedItems.reduce((sum, d) => sum + (d.taxAmount || 0), 0)
    const totalFloodCess = selectedItems.reduce((sum, d) => sum + (d.FloodCess || 0), 0)

    // Calculations
    const discount = formData.Discount || 0
    const fineAmount = formData.FineAmount || 0
    const netAmount = totalAmount - discount + fineAmount
    const balance = netAmount - paidAmount

    setFormData((prev) => ({
      ...prev,
      TotalFee: totalFee,
      TotalAmount: totalAmount,
      PaidAmount: paidAmount,
      totalTax,
      totalFloodCess,
      NetAmount: netAmount,
      Balance: balance >= 0 ? balance : 0,
    }))
  }

  useEffect(() => {
    const selectedItems = feeDetails.filter((d) => d.selected)
    const totalAmount = selectedItems.reduce((sum, d) => sum + (d.DueAmount || 0), 0)
    const paidAmount = selectedItems.reduce((sum, d) => sum + (d.PaidAmount || 0), 0)
    const discount = parseFloat(formData.Discount) || 0
    const fineAmount = parseFloat(formData.FineAmount) || 0
    const netAmount = totalAmount - discount + fineAmount
    const balance = netAmount - paidAmount

    setFormData((prev) => ({
      ...prev,
      TotalAmount: totalAmount,
      PaidAmount: paidAmount,
      NetAmount: netAmount,
      Balance: balance >= 0 ? balance : 0,
    }))
  }, [formData.Discount, formData.FineAmount, feeDetails])

  const validate = () => {
    const newErrors = {}
    if (!formData.Admno) newErrors.Admno = 'Admission number is required'
    if (!formData.Date) newErrors.Date = 'Date is required'
    if (!studentData && mode !== 'edit') newErrors.Admno = 'Please search a valid student'
    if (feeDetails.filter((d) => d.selected).length === 0)
      newErrors.details = 'Select at least one fee item'
    if (!formData?.CashBank) newErrors.CashBank = 'Cash/Bank field is required'
    if (formData.PaidAmount <= 0) newErrors.PaidAmount = 'Paid amount must be greater than 0'
    setErrors(newErrors)

    return Object.keys(newErrors).length === 0
  }

  const handleBack = () => {
    navigate(-1)
  }

  const handleClear = () => {
    setFormData((prev) => ({
      ...prev,
      ...(mode === 'add' && { Admno: '' }),
      TotalFee: 0,
      TotalAmount: 0,
      PaidAmount: 0,
      Balance: 0,
      Discount: 0,
      Narration: '',
      PayingAmount: '',
      FineAmount: 0,
      NetAmount: 0,
      ChequeNo: '',
    }))
    if (mode === 'add') {
      fetchNextVoucherNo()
      setStudentData(null)
      setFeeDetails([])
    }
    setErrors({})
  }

  const handleSaveClick = async () => {

    if (isSaving || !validate()) {
      showToast.error('Please fix validation errors before saving')
      return
    }

    try {
      setIsSaving(true)
      const selectedDetails = feeDetails
        .filter((d) => d.selected)
        .map((d) => ({
          FeeMonthId: d.FeeMonthId,
          LedgerId: d.LedgerId,
          DueAmount: d.DueAmount,
          PaidAmount: d.PaidAmount,
          PaidStatus: d.PaidAmount >= d.DueAmount,
          ChequeNo: formData.ChequeNo ? parseInt(formData.ChequeNo) : null,
          ChequeDate: formData.ChequeDate,
          UserId: String(userId),
          FeeAmount: d.FeeAmount,
          taxId: d.taxId || '',
          taxType: d.taxType || '',
          taxAmount: d.taxAmount || 0,
          FloodCess: d.FloodCess || 0,
        }))

      const payload = {
        VoucherNo: formData.VoucherNo,
        InvoiceNo: formData.InvoiceNo || formData.VoucherNo,
        suffixPrefixId: formData.suffixPrefixId,
        Date: formData.Date,
        Admno: formData.Admno,
        AccYear: formData.AccYear,
        LedgerId: formData.CashBank,
        TotalAmount: formData.TotalAmount,
        PaidAmount: formData.PaidAmount,
        Balance: formData.Balance,
        Discount: parseFloat(formData.Discount) || 0,
        totalTax: formData.totalTax,
        totalFloodCess: formData.totalFloodCess,
        status: formData.status,
        Narration: formData.Narration,
        FinancialYearId: formData.FinancialYearId,
        Canceled: formData.Canceled,
        branchId: branchId,
        voucherType: "Fee Collection",
        yearId: activeYear?.AccYearId || '',
        CreatedUser: String(userId || 'admin'),
        details: selectedDetails,
      }


      if (mode === 'add') {
        const res = await axiosInstance.post('save-paymentmaster', payload)
        showToast.success('Fee collection saved successfully')

      } else {
        await axiosInstance.post(`update-paymentmaster/${FeePaymentMasterId}`, payload)
        showToast.success('Fee collection updated successfully')
      }

      if (formData.PrintAfterSave) {
        printFeeReceipt({
          receiptNo: formData.VoucherNo,
          date: formData.Date,
          admNo: formData.Admno,
          studentName: studentData?.Name || studentData?.name || '',
          className: `${studentData?.Standard} ${studentData?.Division || ''}`.trim(),
          accYear: formData.AccYear,
          cashBank: dropdownData.cashBankOptions.find(o => o.value === formData.LedgerId)?.label || 'Cash',
          details: selectedDetails.map((d, i) => ({
            ...d,
            FeeMonth: feeDetails.filter(f => f.selected)[i]?.FeeMonth || '',
            LedgerName: feeDetails.filter(f => f.selected)[i]?.LedgerName || '',
          })),
          totalAmount: formData.TotalAmount,
          paidAmount: formData.PaidAmount,
          balance: formData.Balance,
          narration: formData.Narration,
          preparedBy: String(userId || 'admin'),
        })
      }

      handleClear()
      if (mode === 'add') {
        fetchNextVoucherNo()
      }
    } catch (err) {
      console.error('Save failed:', err)
      showToast.error('Failed to save fee collection')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = async () => {
    const selectedDetails = feeDetails.filter((d) => d.selected)

    if (selectedDetails.length === 0) {
      showToast.error('Please select at least one fee item to cancel')
      return
    }
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'You want to cancel the selected fee items?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, cancel it!',
      cancelButtonText: 'No'
    })

    if (!result.isConfirmed) return

    try {
      setIsSaving(true)

      const payload = {
        data: selectedDetails.map((d) => ({
          FeePaymentDetailsId: d.FeePaymentDetailsId,
          AccYear: formData.AccYear,
          AdmNo: formData.Admno,
          StandardId: studentData?.StandardId || studentData?.standard_id || '',
          DivisionId: studentData?.DivisionId || studentData?.division_id || '',
          FeeMonthId: d.FeeMonthId,
          LedgerId: d.LedgerId,
          FeeCancelDate: new Date().toISOString().replace('T', ' ').substring(0, 19),
          Amount: d.PaidAmount,
          Status: true,
          branchId: branchId,
           userId: String(userId),
          CreatedUser: String(userId || 'admin'),
        })),
      }

      await axiosInstance.post('fee-payment-cancel/store', payload)
      showToast.success('Fee items cancelled successfully')

      // Refresh data after cancel
      if (FeePaymentMasterId) {
        await fetchFeeCollectionData()
      } else {
        await fetchStudentByAdmno(formData.Admno)
      }
    } catch (err) {
      console.error('Fee cancel failed:', err)
      showToast.error('Failed to cancel fee items')
    } finally {
      setIsSaving(false)
    }
  }

  const handleReprint = () => {
    printFeeReceipt({
      receiptNo: formData.VoucherNo,
      date: formData.Date,
      admNo: formData.Admno,
      studentName: studentData?.Name || studentData?.name || '',
      className: `${studentData?.Standard} ${studentData?.Division || ''}`.trim(),
      accYear: formData.AccYear,
      cashBank: dropdownData.cashBankOptions.find(o => o.value === formData.CashBank)?.label || 'Cash',
      details: feeDetails.filter(d => d.selected).map(d => ({
        FeeMonthId: d.FeeMonthId,
        LedgerId: d.LedgerId,
        DueAmount: d.DueAmount,
        PaidAmount: d.PaidAmount,
        FeeMonth: d.FeeMonth,
        LedgerName: d.LedgerName,
        taxAmount: d.taxAmount || 0,
        FloodCess: d.FloodCess || 0,
      })),
      totalAmount: formData.TotalAmount,
      paidAmount: formData.PaidAmount,
      balance: formData.Balance,
      narration: formData.Narration,
      preparedBy: String(userId || 'admin'),
    })
  }


  const handleDeleteClick = async () => {
    if (!FeePaymentMasterId) return

    if (!window.confirm('Are you sure you want to delete this fee collection?')) {
      return
    }

    try {
      setIsSaving(true)
      await axiosInstance.get(`paymentmaster-delete/${FeePaymentMasterId}`)
      showToast.success('Fee collection deleted successfully')
      navigate(-1)
    } catch (err) {
      console.error('Delete failed:', err)
      showToast.error('Failed to delete fee collection')
    } finally {
      setIsSaving(false)
    }
  }

    if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <div className="overflow-auto min-h-screen bg-gray-50">
      <StudentSelectionModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSelectStudent={handleSelectStudent}
        branchId={branchId}
      />

      <FeeReminderModal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        reminders={feeReminders}
        studentName={studentData?.Name || studentData?.name || ''}
      />

      <Navbar
        menus={menus}
        pageTitle={t('apps.fees')}
        subTitle="Fee Collection"
        actionButtons={[
          {
            label: 'Close',
            onClick: handleBack,
            icon: <FaTimes size={14} />,
            disabled: isSaving,
          },
          {
            label: 'Clear',
            onClick: handleClear,
            icon: <FaEraser size={14} />,
            disabled: isSaving,
          },
          ...(mode === 'edit'
            ? [
              ...(canDelete ? [{
                label: 'Delete',
                onClick: handleDeleteClick,
                icon: <FaTrash size={14} />,
                variant: 'danger',
                disabled: isSaving,
              }] : []),
              {
                label: 'Reprint',
                onClick: handleReprint,
                icon: <FaPrint size={14} />,
                disabled: isSaving,
              },
            ]
            : []),
          ...((mode === 'edit' ? canEdit : canAdd) ? [{
            label: isSaving
              ? mode === 'edit' ? 'Updating...' : 'Saving...'
              : mode === 'edit' ? 'Update' : t('common.actions.save'),
            onClick: handleSaveClick,
            icon: <FaSave size={14} />,
            disabled: isSaving,
          }] : []),
        ]}
      />

      <div className="p-2">
        <div className="grid grid-cols-1 lg:grid-cols-10 gap-2">
          {/* Left Panel - 60% width */}
          <div className="lg:col-span-6">
            <LeftPanel
              mode={mode}
              formData={formData}
              errors={errors}
              feeDetails={feeDetails}
              dropdownData={dropdownData}
              isSaving={isSaving}
              isLoadingStudent={isLoadingStudent}
              handleChange={handleChange}
              handleDropdownChange={handleDropdownChange}
              handleAdmnoSearch={handleAdmnoSearch}
              handleAdmnoKeyDown={handleAdmnoKeyDown}
              handleFeeSelect={handleFeeSelect}
              handleSelectAll={handleSelectAll}
              handleDeselectAll={handleDeselectAll}
              handlePaidAmountChange={handlePaidAmountChange}
              handleClear={handleClear}
              handleSaveClick={handleSaveClick}
              handleDueAmountChange={handleDueAmountChange}
              handlePayingAmountKeyDown={handlePayingAmountKeyDown}
              handleCancel={handleCancel}
            />
          </div>

          {/* Right Panel - 40% width */}
          <div className="lg:col-span-4">
            <RightPanel studentData={studentData} accYear={formData.AccYear} admno={formData.Admno} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default FeeCollectionForm