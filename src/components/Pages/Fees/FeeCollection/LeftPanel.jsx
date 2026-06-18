import React from 'react'
import FeeCollectionFormHeader from './FeeCollectionFormHeader'
import GridSection from './GridSection'
import FooterSection from './FooterSection'

const LeftPanel = ({
  handleCancel,
  mode,
  formData,
  errors,
  feeDetails,
  dropdownData,
  isSaving,
  isLoadingStudent,
  handleChange,
  handleDropdownChange,
  handleAdmnoSearch,
  handleAdmnoKeyDown,
  handleFeeSelect,
  handleSelectAll,
  handleDeselectAll,
  handlePaidAmountChange,
  handleClear,
  handleSaveClick,
  handleDueAmountChange,
  handlePayingAmountKeyDown
}) => {
  return (
    <div className="bg-white rounded border border-gray-200 overflow-hidden flex flex-col h-full">
      <FeeCollectionFormHeader
        mode={mode}
        formData={formData}
        errors={errors}
        dropdownData={dropdownData}
        isLoadingStudent={isLoadingStudent}
        handleChange={handleChange}
        handleDropdownChange={handleDropdownChange}
        handleAdmnoSearch={handleAdmnoSearch}
        handleAdmnoKeyDown={handleAdmnoKeyDown}
        handlePayingAmountKeyDown={handlePayingAmountKeyDown}
      />
      <GridSection
        feeDetails={feeDetails}
        errors={errors}
        handleFeeSelect={handleFeeSelect}
        handleSelectAll={handleSelectAll}
        handleDeselectAll={handleDeselectAll}
        handlePaidAmountChange={handlePaidAmountChange}
        formData={formData}
        handleChange={handleChange}
        handleDueAmountChange={handleDueAmountChange} 
      />
      <FooterSection
        formData={formData}
        errors={errors}
        dropdownData={dropdownData}
        isSaving={isSaving}
        handleChange={handleChange}
        handleDropdownChange={handleDropdownChange}
        handleClear={handleClear}
        handleSaveClick={handleSaveClick}
        mode={mode}
        handleCancel={handleCancel}
      />
    </div>
  )
}

export default LeftPanel