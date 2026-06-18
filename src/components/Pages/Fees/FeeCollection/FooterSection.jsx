import React from 'react'
import { useTranslation } from 'react-i18next'

/* ── Main Footer Component ───────────────────────────────── */
const FooterSection = ({
  formData,
  errors,
  dropdownData,
  isSaving,
  handleChange,
  handleDropdownChange,
  handleCancel,
  handleSaveClick,
  mode
}) => {
  const { t } = useTranslation()

  return (
    <div className="px-3 py-2 border-t border-gray-300 bg-[#f0f0f0] text-[12px]">

      {/* ── Row 1: Fee Cancel | Narration | Total Fee ── */}
      <div className="flex items-center gap-3 mb-1">

        <button
          type="button"
          onClick={handleCancel}
          className="text-[12px] text-red-600 underline hover:text-red-800 whitespace-nowrap cursor-pointer font-medium"
        >
          Fee Cancel
        </button>


        <label className="text-[12px] text-gray-700 whitespace-nowrap">Narration</label>
        <input
          name="Narration"
          type="text"
          value={formData.Narration || ''}
          onChange={handleChange}
          className="flex-1 h-[22px] px-1 text-[12px] border-b border-gray-400 bg-white
                     focus:outline-none focus:border-blue-500"
        />

        <div className="flex items-center gap-2 whitespace-nowrap ml-auto">
          <span className="text-[12px] text-gray-700 font-medium">Total Fee</span>
          <span className="text-[13px] font-bold text-red-600 font-mono min-w-[80px] text-right">
            {(formData.TotalFee || 0).toFixed(2)}
          </span>
        </div>
      </div>

      {/* ── Row 2 + 3 + 4: Two-column layout ── */}
      <div className="flex gap-4">

        {/* ── Left Column: Ledger, Fine, Checkboxes ── */}
        <div className="flex flex-col justify-end gap-1 w-[45%]">

          {/* Ledger Name */}
          <div className="flex items-center gap-1">
            <label className="text-[12px] text-gray-700 whitespace-nowrap min-w-[80px]">
              Ledger Name
            </label>
            <select
              name="LedgerId"
              value={formData.LedgerId ?? ''}
              onChange={(e) => handleDropdownChange('LedgerId', e.target.value)}
              className="flex-1 h-[22px] px-1 text-[12px] border border-gray-400 bg-white
                         focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value=""></option>
              {(dropdownData?.ledgers || []).map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Fine Amount */}
          <div className="flex items-center gap-1">
            <label className="text-[12px] text-gray-700 whitespace-nowrap min-w-[80px]">
              Fine Amount
            </label>
            <input
              name="FineAmount"
              type="number"
              value={formData.FineAmount ?? ''}
              onChange={handleChange}
              step="0.01"
              min="0"
              className="w-[80px] h-[22px] px-1 text-[12px] text-right font-mono
                         border-b border-gray-400 bg-white
                         focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Checkboxes row */}
          <div className="flex items-center gap-4 mt-1">
            <label className="flex items-center gap-1 cursor-pointer select-none">
              <input
                type="checkbox"
                name="PrintAfterSave"
                checked={formData.PrintAfterSave || false}
                onChange={handleChange}
                className="w-3.5 h-3.5 cursor-pointer accent-gray-700"
              />
              <span className="text-[12px] text-gray-700">Print after Save</span>
            </label>
          </div>
        </div>

        {/* ── Right Column: Totals, Paid, Balance ── */}
        <div className="flex flex-col gap-0.5 flex-1">

          {/* Total Amount */}
          <div className="flex items-center justify-end gap-2">
            <span className="text-[12px] text-gray-700 font-medium whitespace-nowrap">
              Total Amount
            </span>
            <input
              readOnly
              value={Number(formData.TotalAmount || 0).toFixed(2)}
              className="w-[100px] h-[22px] px-1 text-[12px] text-right font-mono
                         border-b border-gray-400 bg-transparent text-red-600
                         focus:outline-none cursor-default"
            />
          </div>

          {/* Discount */}
          {/* <div className="flex items-center justify-end gap-2">
            <span className="text-[12px] text-gray-700 font-medium whitespace-nowrap">
              Discount
            </span>
            <input
              name="Discount"
              type="number"
              value={formData.Discount ?? ''}
              onChange={handleChange}
              step="0.01"
              min="0"
              placeholder="0.00"
              className="w-[100px] h-[22px] px-1 text-[12px] text-right font-mono
                         border-b border-gray-400 bg-white
                         focus:outline-none focus:border-blue-500"
            />
          </div> */}

          {/* Net Amount */}
          <div className="flex items-center justify-end gap-2">
            <span className="text-[12px] text-gray-700 font-medium whitespace-nowrap">
              Net Amount
            </span>
            <input
              readOnly
              value={(formData.NetAmount || 0).toFixed(2)}
              className="w-[100px] h-[22px] px-1 text-[12px] text-right font-mono
                         border-b border-gray-400 bg-transparent text-red-600
                         focus:outline-none cursor-default"
            />
          </div>

          {/* Paid Amount - prominent */}
          <div className="flex items-center justify-end gap-2 mt-1">
            <span className="text-[14px] text-gray-800 font-bold whitespace-nowrap">
              Paid Amount
            </span>
            <input
              readOnly
              value={Number(formData.PaidAmount || 0).toFixed(2)}
              className="w-[100px] h-[28px] px-2 text-[16px] text-right font-mono font-bold
                         border-2 border-gray-500 bg-white text-red-600
                         focus:outline-none cursor-default"
            />
          </div>

          {/* Balance */}
          <div className="flex items-center justify-end gap-2">
            <span className="text-[12px] text-gray-700 font-medium whitespace-nowrap">
              Balance
            </span>
            <input
              readOnly
              value={Number(formData.Balance || 0).toFixed(2)}
              className="w-[100px] h-[22px] px-1 text-[12px] text-right font-mono
                         border-b border-gray-400 bg-transparent text-gray-800
                         focus:outline-none cursor-default"
            />
          </div>

          {/* Cancelled + Export to PDF */}
          <div className="flex items-center justify-end gap-4 mt-1">
            <label className="flex items-center gap-1 cursor-pointer select-none">
              <input
                type="checkbox"
                name="Canceled"
                checked={formData.Canceled || false}
                onChange={handleChange}
                className="w-3.5 h-3.5 cursor-pointer accent-gray-700"
              />
              <span className="text-[12px] text-gray-700">Cancelled</span>
            </label>

          </div>
        </div>
      </div>
    </div>
  )
}

export default FooterSection