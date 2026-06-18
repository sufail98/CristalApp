import React from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextArea from '../../../../Common/LayOut/Textarea'
import TextInput from '../../../../Common/LayOut/Textinput'

const ContraVoucherHeader = ({
    header,
    onChange,
    errors,
    dropdownOptions,
    isEditMode,
}) => {
    const {
        cashBankLedgerOptions,
        cashBankLedgerLoading,
        costCentreOptions,
        branchOptions,
        postedStatusOptions,
        typeOptions,
    } = dropdownOptions

    return (
        <div className="p-1">
            {/* Row 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <TextInput
                    label="Voucher Code"
                    value={header.voucherCode}
                    onChange={(e) => onChange('voucherCode', e.target.value)}
                    placeholder="e.g. C001"
                    required
                    error={errors.voucherCode}
                    readOnly={isEditMode}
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

                {/* <TextInput
                    label="Voucher No"
                    value={header.voucherNo}
                    onChange={(e) => onChange('voucherNo', e.target.value)}
                    placeholder="Auto"
                    readOnly={isEditMode}
                    size="sm"
                /> */}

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

                <Dropdown
                    label="Type *"
                    options={typeOptions}
                    value={header.type}
                    onChange={(val) => onChange('type', val)}
                    placeholder="Select type"
                    size="sm"
                    error={errors.type}
                />

                {/* <Dropdown
                    label="Cost Centre"
                    options={costCentreOptions}
                    value={header.costCentreId}
                    onChange={(val) => onChange('costCentreId', val)}
                    placeholder="Select cost centre"
                    size="sm"
                /> */}

                {/* <Dropdown
                    label="Posted Status"
                    options={postedStatusOptions}
                    value={header.postedStatus}
                    onChange={(val) => onChange('postedStatus', val)}
                    placeholder="Select status"
                    size="sm"
                /> */}

                <TextArea
                    label="Narration"
                    value={header.narration}
                    onChange={(e) => onChange('narration', e.target.value)}
                    placeholder="Enter contra narration..."
                    rows={2}
                    maxLength={500}
                    showCharCount
                />
            </div>
        </div>
    )
}

export default React.memo(ContraVoucherHeader)