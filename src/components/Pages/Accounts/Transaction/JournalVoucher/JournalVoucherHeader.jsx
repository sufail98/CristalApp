import React from 'react'
import Dropdown from '../../../../Common/LayOut/Dropdown'
import TextArea from '../../../../Common/LayOut/Textarea'
import TextInput from '../../../../Common/LayOut/Textinput'

const JournalVoucherHeader = ({
  header,
  onChange,
  errors,
  dropdownOptions,
  isEditMode,
}) => {
  const {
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
          onChange={(e) => onChange('voucherCode', e.target.value)}
          placeholder="e.g. JV-2026-001"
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
          type="number"
          value={header.voucherNo}
          onChange={(e) => onChange('voucherNo', e.target.value)}
          placeholder="Auto"
          readOnly={isEditMode}
          size="sm"
        />
          <TextInput
          label="Reference No"
          value={header.referenceNo}
          onChange={(e) => onChange('referenceNo', e.target.value)}
          placeholder="REF-001"
          size="sm"
        />

        <TextInput
          label="Reference Date"
          type="date"
          value={header.referenceDate}
          onChange={(e) => onChange('referenceDate', e.target.value)}
          size="sm"
        />
          <TextArea
          label="Narration"
          value={header.narration}
          onChange={(e) => onChange('narration', e.target.value)}
          placeholder="Enter voucher narration..."
          rows={2}
          maxLength={500}
          showCharCount
        />
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
      

      
        {/* <Dropdown
          label="Cost Centre"
          options={costCentreOptions}
          value={header.costCentreId}
          onChange={(val) => onChange('costCentreId', val)}
          placeholder="Select cost centre"
          searchable
          size="sm"
        /> */}
      </div>

    

   
    </div>
  )
}

export default React.memo(JournalVoucherHeader)