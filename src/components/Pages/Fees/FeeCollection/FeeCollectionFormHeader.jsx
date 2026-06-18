import React, { useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { FaSearch, FaChevronLeft, FaChevronRight, FaSpinner } from 'react-icons/fa'
import TextInput from '../../../Common/LayOut/Textinput'
// import TextInput from '../../../Common/LayOut/TextInput'





/* ── Main Header Component ───────────────────────────────── */
const FeeCollectionFormHeader = ({
    mode,
    formData,
    errors,
    dropdownData,
    handleChange,
    handleDropdownChange,
    handleAdmnoSearch,
    handleAdmnoKeyDown,
    isLoadingStudent,
    handlePayingAmountKeyDown
}) => {
    const { t } = useTranslation()
    const admnoInputRef = useRef(null)

    useEffect(() => {
        if (admnoInputRef.current && !isLoadingStudent) {
            admnoInputRef.current.focus()
        }
    }, [isLoadingStudent])

    const selectedLedger = dropdownData.cashBankOptions?.find(
        (opt) => opt.value === formData.CashBank
    )
    const isCashAccount = selectedLedger?.label?.toLowerCase().includes('cash')

    const labelCls = "text-[11px] font-semibold text-gray-600 whitespace-nowrap pl-2 text-left"
    const inputCls = "w-full h-[26px] px-1.5 text-[12px] border border-gray-300 rounded bg-white text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-400 focus:border-blue-400"
    const disabledInputCls = "w-full h-[26px] px-1.5 text-[12px] border border-gray-200 rounded bg-gray-100 text-gray-500 cursor-not-allowed"

    return (
        <div className="px-2 py-1.5 relative">
            {isLoadingStudent && (
                <div className="absolute inset-0 bg-white bg-opacity-70 rounded flex items-center justify-center z-50 pointer-events-none">
                    <div className="flex flex-col items-center gap-2">
                        <FaSpinner className="text-blue-500 text-2xl animate-spin" />
                        <span className="text-sm text-gray-600 font-medium">Loading student details...</span>
                    </div>
                </div>
            )}

            <table className="w-full border-separate border-spacing-y-[4px]">
                <colgroup>
                    <col style={{ width: '90px' }} />
                    <col />
                    <col style={{ width: '90px' }} />
                    <col />
                </colgroup>
                <tbody>

                    {/* Row 1: Receipt No | Acc Year */}
                    <tr>
                        <td className={labelCls}>Receipt No</td>
                        <td>
                            <input
                                name="VoucherNo"
                                value={formData.VoucherNo ?? ''}
                                onChange={handleChange}
                                disabled={formData.AutoVoucher || isLoadingStudent}
                                className={`${formData.AutoVoucher || isLoadingStudent ? disabledInputCls : inputCls} font-semibold text-red-600 ${errors.VoucherNo ? 'border-red-400 ring-1 ring-red-200' : ''}`}
                            />
                        </td>
                        <td className={labelCls}>Acc Year</td>
                        <td>
                            <input
                                name="AccYear"
                                value={formData.AccYear ?? ''}
                                onChange={handleChange}
                                disabled
                                className={disabledInputCls}
                            />
                        </td>
                    </tr>

                    {/* Row 2: Admno | Date */}
                    <tr>
                        <td className={labelCls}>
                            Admno <span className="text-red-500">*</span>
                        </td>
                        <td>
                            <div className="flex">
                                <input
                                    ref={admnoInputRef}
                                    name="Admno"
                                    value={formData.Admno ?? ''}
                                    onChange={handleChange}
                                    onKeyDown={handleAdmnoKeyDown}
                                    placeholder="Admno"
                                    disabled={isLoadingStudent}
                                    readOnly={mode === 'edit'}
                                    className={`${isLoadingStudent || mode === 'edit' ? disabledInputCls : inputCls} font-semibold text-green-700 rounded-r-none border-r-0 flex-1 ${errors.Admno ? 'border-red-400 ring-1 ring-red-200' : ''}`}
                                />
                                <button
                                    type="button"
                                    onClick={handleAdmnoSearch}
                                    disabled={mode === 'edit' || isLoadingStudent}
                                    className={`h-[26px] w-[26px] flex items-center justify-center text-white rounded-r border shrink-0 transition-colors ${mode === 'edit' || isLoadingStudent ? 'bg-gray-400 border-gray-400 cursor-not-allowed' : 'bg-primary hover:bg-blue-600 border-blue-500'}`}
                                >
                                    {isLoadingStudent ? <FaSpinner className="text-[10px] animate-spin" /> : <FaSearch size={10} />}
                                </button>
                            </div>
                        </td>
                        <td className={labelCls}>
                            Date <span className="text-red-500">*</span>
                        </td>
                        <td>
    <TextInput
        type="date"
        name="Date"
        value={formData.Date ?? ''}
        onChange={handleChange}
        disabled={isLoadingStudent}
        error={errors.Date}
        size="sm"
    />
</td>
                    </tr>

                    {/* Row 3: Cash/Bank | Cheque No */}
                    <tr>
                        <td className={labelCls}>Cash / Bank</td>
                        <td>
                            <select
                                name="CashBank"
                                value={formData.CashBank ?? ''}
                                onChange={(e) => handleDropdownChange('CashBank', e.target.value)}
                                disabled={isLoadingStudent}
                                className={`${isLoadingStudent ? disabledInputCls : inputCls} appearance-none bg-[url('data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2210%22%20height%3D%2210%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23666%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22M6%209l6%206%206-6%22/%3E%3C/svg%3E')] bg-[length:10px] bg-[right_4px_center] bg-no-repeat pr-5 ${errors.CashBank ? 'border-red-400 ring-1 ring-red-200' : ''}`}
                            >
                                {dropdownData.cashBankOptions?.map((opt) => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                            </select>
                        </td>
                        <td className={labelCls}>Cheque No</td>
                        <td>
                            <input
                                name="ChequeNo"
                                value={formData.ChequeNo ?? ''}
                                onChange={handleChange}
                                disabled={isCashAccount || isLoadingStudent}
                                placeholder={isCashAccount ? '—' : 'Cheque No'}
                                className={isCashAccount || isLoadingStudent ? disabledInputCls : inputCls}
                            />
                        </td>
                    </tr>

                    {/* Row 4: Paying Amount | Cheque Date */}
                    <tr>
                        <td className={labelCls}>Paying Amount</td>
                        <td>
                            <input
                                type="number"
                                name="PayingAmount"
                                value={formData.PayingAmount ?? ''}
                                onChange={handleChange}
                                onKeyDown={handlePayingAmountKeyDown}
                                placeholder="0.00"
                                step="0.01"
                                disabled={isLoadingStudent}
                                className={`${isLoadingStudent ? disabledInputCls : inputCls} font-semibold`}
                            />
                        </td>
                        <td className={labelCls}>Cheque Date</td>
                        <td>
    <TextInput
        type="date"
        name="ChequeDate"
        value={formData.ChequeDate ?? ''}
        onChange={handleChange}
        disabled={isCashAccount || isLoadingStudent}
        size="sm"
    />
</td>
                    </tr>

                </tbody>
            </table>
        </div>
    )
}

export default FeeCollectionFormHeader