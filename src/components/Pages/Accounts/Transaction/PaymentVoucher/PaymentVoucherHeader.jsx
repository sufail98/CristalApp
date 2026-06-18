import React from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextArea from '../../../../Common/LayOut/Textarea'
import TextInput from '../../../../Common/LayOut/Textinput'

const PaymentVoucherHeader = ({
    header,
    onChange,
    errors,
    dropdownOptions,
    isEditMode,
}) => {
    const {
        cashBankLedgerOptions,
        cashBankLedgerLoading,
        suffixPrefixOptions,
        costCentreOptions,
        branchOptions,
        postedStatusOptions,
    } = dropdownOptions

    return (
        <div className="p-1">
            {/* Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <TextInput
                    label="Voucher Code"
                    value={header.voucherCode}
                    onChange={(e) =>
                        onChange('voucherCode', e.target.value)
                    }
                    placeholder="e.g. P001"
                    required
                    error={errors.voucherCode}
                    size="sm"
                />

                <TextInput
                    label="Date"
                    type="date"
                    value={header.date}
                    onChange={(e) => onChange('date', e.target.value)}
                    required
                    error={errors.date}
                    size="sm"
                />

                <TextInput
                    label="Voucher No"
                    value={header.voucherNo}
                    onChange={(e) =>
                        onChange('voucherNo', e.target.value)
                    }
                    placeholder="Auto"
                    readOnly={isEditMode}
                    size="sm"
                />

                <Dropdown
                    label="Cash/Bank Account *"
                    options={cashBankLedgerOptions}
                    value={header.ledgerId}
                    onChange={(val) => onChange('ledgerId', val)}
                    placeholder={
                        cashBankLedgerLoading
                            ? 'Loading...'
                            : 'Select cash/bank account'
                    }
                    searchable
                    size="sm"
                    error={errors.ledgerId}
                    disabled={cashBankLedgerLoading}
                />

                <TextInput
                    label="Reference No"
                    value={header.ReferenceNo}
                    onChange={(e) =>
                        onChange('ReferenceNo', e.target.value)
                    }
                    placeholder="REF-001"
                    size="sm"
                />

                <TextInput
                    label="Reference Date"
                    type="date"
                    value={header.ReferenceDate}
                    onChange={(e) =>
                        onChange('ReferenceDate', e.target.value)
                    }
                    size="sm"
                />

                <TextArea
                    label="Narration"
                    value={header.narration}
                    onChange={(e) =>
                        onChange('narration', e.target.value)
                    }
                    placeholder="Enter payment narration..."
                    rows={2}
                    maxLength={500}
                    showCharCount
                />
            </div>
        </div>
    )
}

export default React.memo(PaymentVoucherHeader)