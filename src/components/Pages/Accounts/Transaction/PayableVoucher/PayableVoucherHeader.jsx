import React from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextArea from '../../../../Common/LayOut/Textarea'
import TextInput from '../../../../Common/LayOut/Textinput'

const PayableVoucherHeader = ({
    header,
    onChange,
    errors,
    dropdownOptions,
    isEditMode,
    billBalance,
}) => {
    const {
        ledgerOptions,
        ledgerLoading,
        cashBankLedgerOptions,
        cashBankLedgerLoading,
        employeeOptions,
        employeeLoading,
        costCentreOptions,
        postedStatusOptions,
        paymentModeOptions,
        taxTypeOptions,
    } = dropdownOptions

    const showCashFields =
        header.paymentMode === 'Cash' || header.paymentMode === 'Both'
    const showBankFields =
        header.paymentMode === 'Bank' || header.paymentMode === 'Both'

    return (
        <div className="bg-white shadow-sm border border-gray-200 rounded-lg mb-4">
            <div className="p-4">
                {/* ── Basic Information ───────────────────────────── */}
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3 pb-2 border-b">
                        Basic Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <TextInput
                            label="Voucher Code *"
                            value={header.voucherCode}
                            onChange={(e) => onChange('voucherCode', e.target.value)}
                            placeholder="e.g. PAY001"
                            required
                            error={errors.voucherCode}
                            size="sm"
                        />

                        <TextInput
                            label="Date *"
                            type="date"
                            value={header.date}
                            onChange={(e) => onChange('date', e.target.value)}
                            required
                            error={errors.date}
                            size="sm"
                        />
{/* 
                        <TextInput
                            label="Voucher No"
                            value={header.voucherNo}
                            onChange={(e) => onChange('voucherNo', e.target.value)}
                            placeholder="Auto"
                            readOnly={isEditMode}
                            size="sm"
                        /> */}

                        <Dropdown
                            label="Ledger Account *"
                            options={ledgerOptions}
                            value={header.ledgerId}
                            onChange={(val) => onChange('ledgerId', val)}
                            placeholder={
                                ledgerLoading ? 'Loading...' : 'Select ledger'
                            }
                            searchable
                            size="sm"
                            error={errors.ledgerId}
                            disabled={ledgerLoading}
                        />
                    </div>
                </div>

                {/* ── Party Information ───────────────────────────── */}
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3 pb-2 border-b">
                        Party Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <TextInput
                            label="Party Name *"
                            value={header.partyName}
                            onChange={(e) => onChange('partyName', e.target.value)}
                            placeholder="Enter party name"
                            required
                            error={errors.partyName}
                            size="sm"
                        />

                        <TextInput
                            label="Party Phone"
                            value={header.partyPhone}
                            onChange={(e) => onChange('partyPhone', e.target.value)}
                            placeholder="Enter phone number"
                            size="sm"
                        />

                        <TextInput
                            label="Party VAT/GST No"
                            value={header.partyVatNo}
                            onChange={(e) => onChange('partyVatNo', e.target.value)}
                            placeholder="Enter VAT/GST number"
                            size="sm"
                        />

                        <TextInput
                            label="Party Address"
                            value={header.partyAddress}
                            onChange={(e) => onChange('partyAddress', e.target.value)}
                            placeholder="Enter address"
                            size="sm"
                        />
                    </div>
                </div>

                {/* ── Payment Information ─────────────────────────── */}
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3 pb-2 border-b">
                        Payment Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <Dropdown
                            label="Payment Mode *"
                            options={paymentModeOptions}
                            value={header.paymentMode}
                            onChange={(val) => onChange('paymentMode', val)}
                            placeholder="Select payment mode"
                            size="sm"
                        />

                        {showCashFields && (
                            <>
                                <Dropdown
                                    label="Cash Ledger *"
                                    options={cashBankLedgerOptions}
                                    value={header.CashLedgerId}
                                    onChange={(val) => onChange('CashLedgerId', val)}
                                    placeholder={
                                        cashBankLedgerLoading
                                            ? 'Loading...'
                                            : 'Select cash ledger'
                                    }
                                    searchable
                                    size="sm"
                                    error={errors.CashLedgerId}
                                    disabled={cashBankLedgerLoading}
                                />

                                <TextInput
                                    label="Cash Amount *"
                                    type="number"
                                    value={header.CashAmount}
                                    onChange={(e) =>
                                        onChange('CashAmount', e.target.value)
                                    }
                                    placeholder="0.00"
                                    error={errors.CashAmount}
                                    size="sm"
                                />

                                <TextInput
                                    label="Cash Reference No"
                                    value={header.CashRefNo}
                                    onChange={(e) =>
                                        onChange('CashRefNo', e.target.value)
                                    }
                                    placeholder="CASH-001"
                                    size="sm"
                                />
                            </>
                        )}

                        {showBankFields && (
                            <>
                                <Dropdown
                                    label="Bank Ledger *"
                                    options={cashBankLedgerOptions}
                                    value={header.BankLedgerId}
                                    onChange={(val) => onChange('BankLedgerId', val)}
                                    placeholder={
                                        cashBankLedgerLoading
                                            ? 'Loading...'
                                            : 'Select bank ledger'
                                    }
                                    searchable
                                    size="sm"
                                    error={errors.BankLedgerId}
                                    disabled={cashBankLedgerLoading}
                                />

                                <TextInput
                                    label="Bank Amount *"
                                    type="number"
                                    value={header.BankAmount}
                                    onChange={(e) =>
                                        onChange('BankAmount', e.target.value)
                                    }
                                    placeholder="0.00"
                                    error={errors.BankAmount}
                                    size="sm"
                                />

                                <TextInput
                                    label="Bank Reference No"
                                    value={header.BankRefNo}
                                    onChange={(e) =>
                                        onChange('BankRefNo', e.target.value)
                                    }
                                    placeholder="BNK-001"
                                    size="sm"
                                />
                            </>
                        )}

                        <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                            <label className="text-xs font-medium text-blue-700 block mb-1">
                                Bill Balance
                            </label>
                            <p className="text-lg font-bold text-blue-800">
                                {billBalance.toFixed(2)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* ── Additional Information ──────────────────────── */}
                <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3 pb-2 border-b">
                        Additional Information
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <TextInput
                            label="Reference No"
                            value={header.ReferenceNo}
                            onChange={(e) => onChange('ReferenceNo', e.target.value)}
                            placeholder="REF-001"
                            size="sm"
                        />

                        <TextInput
                            label="Reference Date"
                            type="date"
                            value={header.ReferenceDate}
                            onChange={(e) => onChange('ReferenceDate', e.target.value)}
                            size="sm"
                        />

                        <Dropdown
                            label="Tax Type"
                            options={taxTypeOptions}
                            value={header.taxType}
                            onChange={(val) => onChange('taxType', val)}
                            placeholder="Select tax type"
                            size="sm"
                        />

                        <Dropdown
                            label="Employee"
                            options={employeeOptions}
                            value={header.employeeId}
                            onChange={(val) => onChange('employeeId', val)}
                            placeholder={
                                employeeLoading ? 'Loading...' : 'Select employee'
                            }
                            searchable
                            size="sm"
                            disabled={employeeLoading}
                        />

                        <Dropdown
                            label="Cost Centre"
                            options={costCentreOptions}
                            value={header.costCentreId}
                            onChange={(val) => onChange('costCentreId', val)}
                            placeholder="Select cost centre"
                            size="sm"
                        />

                        <Dropdown
                            label="Posted Status"
                            options={postedStatusOptions}
                            value={header.postedStatus}
                            onChange={(val) => onChange('postedStatus', val)}
                            placeholder="Select status"
                            size="sm"
                        />

                        {/* <TextInput
                            label="Exchange Rate"
                            type="number"
                            value={header.exchangeRate}
                            onChange={(e) => onChange('exchangeRate', e.target.value)}
                            placeholder="1.00"
                            size="sm"
                            step="0.01"
                        />

                        <TextInput
                            label="Exchange Date"
                            type="date"
                            value={header.exchangeDate}
                            onChange={(e) => onChange('exchangeDate', e.target.value)}
                            size="sm"
                        /> */}
                    </div>
                </div>

                {/* ── Narration ───────────────────────────────────── */}
                <div>
                    <TextArea
                        label="Narration"
                        value={header.narration}
                        onChange={(e) => onChange('narration', e.target.value)}
                        placeholder="Enter narration..."
                        rows={3}
                        maxLength={500}
                        showCharCount
                    />
                </div>
            </div>
        </div>
    )
}

export default React.memo(PayableVoucherHeader)