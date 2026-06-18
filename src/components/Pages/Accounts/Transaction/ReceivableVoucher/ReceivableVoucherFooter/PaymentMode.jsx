import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import Dropdown from '../../../../../Common/LayOut/Dropdown'
import TextInput from '../../../../../Common/LayOut/Textinput'

const PaymentMode = ({
    header,
    onChange,
    errors,
    dropdownOptions,
    finalGrandTotal,
    billBalance,
}) => {
    const { t } = useTranslation()
    const { cashLedgerOptions, bankLedgerOptions, cashBankLedgerLoading } =
        dropdownOptions

    const [paymentMode, setPaymentMode] = useState(header.paymentMode || 'Cash')
    const [balance, setBalance] = useState(billBalance || 0)

    // Handle payment mode change
    const handlePaymentModeChange = (mode) => {
        setPaymentMode(mode)
        onChange('paymentMode', mode)

        // Auto-fill amounts based on payment mode
        if (mode === 'Cash') {
            onChange('CashAmount', finalGrandTotal)
            onChange('BankAmount', 0)
            onChange('CashLedgerId', cashLedgerOptions[0]?.value || '')
            setBalance(0)
        } else if (mode === 'Bank') {
            onChange('CashAmount', 0)
            onChange('BankAmount', finalGrandTotal)
            onChange('BankLedgerId', bankLedgerOptions[0]?.value || '')
            setBalance(0)
        } else if (mode === 'Credit') {
            onChange('CashAmount', 0)
            onChange('BankAmount', 0)
            setBalance(finalGrandTotal)
        }
    }

    // Handle amount changes
    const handleAmountChange = (field, value) => {
        onChange(field, parseFloat(value) || 0)
    }

    // Update balance whenever amounts change
    useEffect(() => {
        const cashAmount = parseFloat(header.CashAmount) || 0
        const bankAmount = parseFloat(header.BankAmount) || 0
        const totalPaid = cashAmount + bankAmount
        const remainingBalance = finalGrandTotal - totalPaid
        setBalance(remainingBalance)
    }, [header.CashAmount, header.BankAmount, finalGrandTotal])

    const handleSelectAll = (e) => {
        e.target.select()
    }

    return (
        <div className="space-y-4">
            {/* Payment Mode Selector */}
            <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Mode
                </label>
                <select
                    value={paymentMode}
                    onChange={(e) => handlePaymentModeChange(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                    <option value="Credit">Credit</option>
                </select>
            </div>

            {/* Cash Row */}
            {(paymentMode === 'Cash' || paymentMode === 'Bank') && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <label className="text-xs font-medium text-gray-700 min-w-[60px]">
                        Cash
                    </label>
                    <Dropdown
                        options={cashLedgerOptions}
                        value={header.CashLedgerId}
                        onChange={(val) => onChange('CashLedgerId', val)}
                        placeholder={
                            cashBankLedgerLoading ? 'Loading...' : 'Select ledger'
                        }
                        searchable
                        size="sm"
                        disabled={cashBankLedgerLoading}
                    />
                    <span className="text-xs font-medium text-gray-700">Amt:</span>
                    <TextInput
                        type="number"
                        value={header.CashAmount || 0}
                        onChange={(e) => handleAmountChange('CashAmount', e.target.value)}
                        onFocus={handleSelectAll}
                        placeholder="0.00"
                        size="sm"
                        className="w-24"
                    />
                    <span className="text-xs font-medium text-gray-700">Ref:</span>
                    <TextInput
                        value={header.CashRefNo || ''}
                        onChange={(e) => onChange('CashRefNo', e.target.value)}
                        onFocus={handleSelectAll}
                        placeholder="Reference"
                        size="sm"
                        className="w-24"
                    />
                </div>
            )}

            {/* Bank Row */}
            {(paymentMode === 'Bank' || paymentMode === 'Credit') && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <label className="text-xs font-medium text-gray-700 min-w-[60px]">
                        Bank
                    </label>
                    <Dropdown
                        options={bankLedgerOptions}
                        value={header.BankLedgerId}
                        onChange={(val) => onChange('BankLedgerId', val)}
                        placeholder={
                            cashBankLedgerLoading ? 'Loading...' : 'Select ledger'
                        }
                        searchable
                        size="sm"
                        disabled={cashBankLedgerLoading}
                    />
                    <span className="text-xs font-medium text-gray-700">Amt:</span>
                    <TextInput
                        type="number"
                        value={header.BankAmount || 0}
                        onChange={(e) => handleAmountChange('BankAmount', e.target.value)}
                        onFocus={handleSelectAll}
                        placeholder="0.00"
                        size="sm"
                        className="w-24"
                    />
                    <span className="text-xs font-medium text-gray-700">Ref:</span>
                    <TextInput
                        value={header.BankRefNo || ''}
                        onChange={(e) => onChange('BankRefNo', e.target.value)}
                        onFocus={handleSelectAll}
                        placeholder="Reference"
                        size="sm"
                        className="w-24"
                    />
                </div>
            )}

            {/* Balance Row */}
            <div className="mt-4 pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-700">Balance</span>
                    <div
                        className={`border-2 rounded px-3 py-1 text-right font-bold text-sm ${
                            Math.abs(balance) < 0.01
                                ? 'border-green-500 text-green-600'
                                : 'border-orange-500 text-orange-600'
                        }`}
                    >
                        {balance.toFixed(2)}
                    </div>
                </div>
                {balance < 0 && (
                    <p className="text-xs text-red-600 mt-1 text-right">
                        Bill balance amount error
                    </p>
                )}
            </div>
        </div>
    )
}

export default React.memo(PaymentMode)