import React from 'react'
import { useTranslation } from 'react-i18next'

const GridSection = ({
  feeDetails,
  errors,
  handleFeeSelect,
  handleSelectAll,
  handleDeselectAll,
  handlePaidAmountChange,
  handleDueAmountChange,
  formData,
  handleChange,
}) => {
  const { t } = useTranslation()

  const totalFee = feeDetails.reduce((sum, d) => sum + (d.FeeAmount || 0), 0)

  return (
    <div className="p-1.5">
      {/* Select All / Deselect All */}
      <div className="flex items-center gap-1.5 mb-1.5">
        <button
          type="button"
          onClick={handleSelectAll}
          className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
        >
          Select All
        </button>
        <button
          type="button"
          onClick={handleDeselectAll}
          className="text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
        >
          Deselect All
        </button>
        {errors.details && (
          <span className="text-xs text-red-500 ml-1">{errors.details}</span>
        )}
      </div>

      {/* Fee Grid Table */}
      <div className="border border-gray-200 rounded overflow-hidden">
        <div className="max-h-[260px] overflow-y-auto">
          <table className="w-full text-xs">
            <thead className="bg-gray-100 sticky top-0 z-10">
              <tr>
                <th className="px-2 py-1.5 text-left font-semibold text-gray-700 w-8">
                  #
                </th>
                <th className="px-2 py-1.5 text-center font-semibold text-gray-700 w-10">
                  Sel
                </th>
                <th className="px-2 py-1.5 text-left font-semibold text-gray-700 min-w-[100px]">
                  Fee Month
                </th>
                <th className="px-2 py-1.5 text-left font-semibold text-gray-700 min-w-[110px]">
                  Fee Head
                </th>
                <th className="px-2 py-1.5 text-right font-semibold text-gray-700 w-24">
                  Due
                </th>
                <th className="px-2 py-1.5 text-right font-semibold text-gray-700 w-24">
                  Paid
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {feeDetails.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-6 text-center text-gray-400"
                  >
                    <span className="text-xs">
                      Search student to load fee details
                    </span>
                  </td>
                </tr>
              ) : (
                feeDetails.map((item, index) => (
                  <tr
                    key={index}
                    className={`transition-colors ${
                      item.selected ? 'bg-blue-50' : 'hover:bg-gray-50'
                    }`}
                  >
                    {/* # */}
                    <td className="px-2 py-1 text-gray-600">
                      {index + 1}
                    </td>

                    {/* Checkbox */}
                    <td className="px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        checked={item.selected || false}
                        onChange={(e) =>
                          handleFeeSelect(index, e.target.checked)
                        }
                        className="w-3 h-3 rounded border-gray-300 cursor-pointer"
                      />
                    </td>

                    {/* Fee Month */}
                    <td className="px-2 py-1 text-gray-800 font-semibold">
                      {item.FeeMonth || item.feeMonthName || '-'}
                    </td>

                    {/* Fee Head */}
                    <td className="px-2 py-1 text-gray-700 text-xs">
                      {item.LedgerName || item.ledgerName || '-'}
                    </td>

                    {/* Due Amount - freely editable when selected, any number allowed */}
                    <td className="px-2 py-1 text-right">
                      {item.selected ? (
                        <input
                          type="number"
                          value={item.DueAmount === '' ? '' : item.DueAmount}
                          onChange={(e) =>
                            handleDueAmountChange(index, e.target.value)
                          }
                          className="w-full text-right px-1 py-0.5 text-xs border border-orange-300 rounded
                                     focus:outline-none focus:ring-1 focus:ring-orange-500 bg-white font-mono"
                          step="0.01"
                          min="0"
                        />
                      ) : (
                        <span
                          className={
                            item.DueAmount > 0
                              ? 'text-red-600 font-semibold font-mono'
                              : 'text-gray-400 font-mono'
                          }
                        >
                          {(parseFloat(item.DueAmount) || 0).toFixed(2)}
                        </span>
                      )}
                    </td>

                    {/* Paid Amount - capped to DueAmount, cannot exceed */}
                    <td className="px-2 py-1 text-right">
                      {item.selected ? (
                        <input
                          type="number"
                          value={item.PaidAmount === '' ? '' : item.PaidAmount}
                          onChange={(e) =>
                            handlePaidAmountChange(index, e.target.value)
                          }
                          onBlur={() => {
                            // On blur, ensure paid doesn't exceed due
                            const due = parseFloat(item.DueAmount) || 0
                            const paid = parseFloat(item.PaidAmount) || 0
                            if (paid > due) {
                              handlePaidAmountChange(index, String(due))
                            }
                          }}
                          className="w-full text-right px-1 py-0.5 text-xs border border-blue-300 rounded
                                     focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white font-mono"
                          step="0.01"
                          min="0"
                          max={parseFloat(item.DueAmount) || 0}
                        />
                      ) : (
                        <span className="text-gray-400 font-mono text-xs">
                          0.00
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default GridSection