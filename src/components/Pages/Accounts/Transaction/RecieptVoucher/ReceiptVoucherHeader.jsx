import React from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextArea from '../../../../Common/LayOut/Textarea'
import TextInput from '../../../../Common/LayOut/Textinput'

const ReceiptVoucherHeader = ({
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
        <div className="grid grid-cols-3 gap-x-4 gap-y-3">

            {/* Row 1 */}
            <TextInput
                label="Receipt No"
                value={header.voucherCode}
                onChange={(e) => onChange('voucherCode', e.target.value)}
                placeholder="e.g. RV-001"
                required
                error={errors.voucherCode}
                size="sm"
            />

            <Dropdown
                label="Sales Man"
                options={dropdownOptions.ledgerOptions}
                value={header.vanExecutiveId}
                onChange={(val) => onChange('vanExecutiveId', val)}
                placeholder="Select Sales Man"
                searchable
                size="sm"
            />

            <TextInput
                label="Reference Date"
                type="date"
                value={header.ReferenceDate}
                onChange={(e) => onChange('ReferenceDate', e.target.value)}
                size="sm"
            />

            {/* Row 2 */}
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
                label="Reference No"
                value={header.ReferenceNo}
                onChange={(e) => onChange('ReferenceNo', e.target.value)}
                placeholder="Enter Reference No"
                size="sm"
            />

            <div /> {/* empty col */}

            {/* Row 3 */}
            <Dropdown
                label="Bank/Cash"
                options={cashBankLedgerOptions}
                value={header.ledgerId}
                onChange={(val) => onChange('ledgerId', val)}
                placeholder={cashBankLedgerLoading ? 'Loading...' : 'Select Bank/Cash'}
                searchable
                required
                size="sm"
                error={errors.ledgerId}
                disabled={cashBankLedgerLoading}
            />

        </div>
    </div>
)
}

export default React.memo(ReceiptVoucherHeader)