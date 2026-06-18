import React from 'react'
import Dropdown from '../../../../Common/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'

// ────────────────────────────────────────────────────────────────────
// Totals Bar
// ────────────────────────────────────────────────────────────────────
const TotalsBar = ({ totalTax, totalAmount }) => (
    <div className="flex flex-wrap items-center gap-6 p-4 bg-gray-50 rounded-b-xl border-t border-gray-200">
        <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Total Tax:</span>
            <span className="text-sm font-bold text-blue-700">
                {totalTax.toFixed(2)}
            </span>
        </div>
        <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Total Amount:</span>
            <span className="text-sm font-bold text-green-700">
                {totalAmount.toFixed(2)}
            </span>
        </div>
        <div className="flex items-center gap-2">
            {totalAmount > 0 && (
                <span className="text-sm font-medium text-emerald-600 flex items-center gap-1">
                    <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                    >
                        <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                        />
                    </svg>
                    Valid
                </span>
            )}
        </div>
    </div>
)

// ────────────────────────────────────────────────────────────────────
// Receivable Details Table
// ────────────────────────────────────────────────────────────────────
const ReceivableDetailsTable = ({
    rows,
    onChange,
    onAdd,
    onRemove,
    errors,
    dropdownOptions,
}) => {
    const { ledgerOptions, ledgerLoading, taxOptions, taxLoading, taxTypeOptions } =
        dropdownOptions

    return (
        <div>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-gray-100 text-gray-600 uppercase text-xs tracking-wider">
                            <th className="px-3 py-3 text-left w-10">#</th>
                            <th className="px-3 py-3 text-left min-w-[180px]">
                                Ledger *
                            </th>
                            <th className="px-3 py-3 text-right w-28">
                                Gross Amount *
                            </th>
                            <th className="px-3 py-3 text-right w-24">
                                Discount %
                            </th>
                            <th className="px-3 py-3 text-right w-28">
                                Net Amount
                            </th>
                            <th className="px-3 py-3 text-left min-w-[120px]">
                                Tax Type
                            </th>
                            <th className="px-3 py-3 text-left min-w-[160px]">Tax</th>
                            <th className="px-3 py-3 text-right w-24">
                                Tax Amount
                            </th>
                            <th className="px-3 py-3 text-right w-28">Amount</th>
                            <th className="px-3 py-3 text-left min-w-[150px]">
                                Narration
                            </th>
                            <th className="px-3 py-3 text-left w-28">Cheque No</th>
                            <th className="px-3 py-3 text-left w-32">
                                Cheque Date
                            </th>
                            <th className="px-3 py-3 text-center w-16">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {rows.map((row, index) => (
                            <tr
                                key={index}
                                className="hover:bg-blue-50/30 transition-colors"
                            >
                                {/* Sl No */}
                                <td className="px-3 py-2 text-gray-400 font-medium">
                                    {index + 1}
                                </td>

                                {/* Ledger */}
                                <td className="px-3 py-2">
                                    <Dropdown
                                        options={ledgerOptions}
                                        value={row.ledgerId}
                                        onChange={(val) =>
                                            onChange(index, 'ledgerId', val)
                                        }
                                        placeholder={
                                            ledgerLoading ? 'Loading...' : 'Select'
                                        }
                                        searchable
                                        size="sm"
                                        error={errors[`rd_${index}_ledgerId`]}
                                        disabled={ledgerLoading}
                                    />
                                </td>

                                {/* Gross Amount */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        type="number"
                                        value={row.grossAmount}
                                        onChange={(e) =>
                                            onChange(
                                                index,
                                                'grossAmount',
                                                e.target.value
                                            )
                                        }
                                        placeholder="0.00"
                                        size="sm"
                                        className="text-right"
                                        error={errors[`rd_${index}_grossAmount`]}
                                    />
                                </td>

                                {/* Discount % */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        type="number"
                                        value={row.discountPercentage}
                                        onChange={(e) =>
                                            onChange(
                                                index,
                                                'discountPercentage',
                                                e.target.value
                                            )
                                        }
                                        placeholder="0"
                                        size="sm"
                                        className="text-right"
                                        min="0"
                                        max="100"
                                    />
                                </td>

                                {/* Net Amount */}
                                <td className="px-3 py-2">
                                    <div className="text-right font-medium text-gray-700 text-sm">
                                        {(row.netAmount || 0).toFixed(2)}
                                    </div>
                                </td>

                                {/* Tax Type */}
                                <td className="px-3 py-2">
                                    <Dropdown
                                        options={taxTypeOptions}
                                        value={row.taxType}
                                        onChange={(val) =>
                                            onChange(index, 'taxType', val)
                                        }
                                        placeholder="Select"
                                        size="sm"
                                    />
                                </td>

                                {/* Tax */}
                                <td className="px-3 py-2">
                                    <Dropdown
                                        options={taxOptions}
                                        value={row.taxId}
                                        onChange={(val) =>
                                            onChange(index, 'taxId', val)
                                        }
                                        placeholder={
                                            taxLoading ? 'Loading...' : 'Select tax'
                                        }
                                        searchable
                                        size="sm"
                                        disabled={taxLoading}
                                    />
                                </td>

                                {/* Tax Amount */}
                                <td className="px-3 py-2">
                                    <div className="text-right font-medium text-blue-700 text-sm">
                                        {(row.taxAmount || 0).toFixed(2)}
                                    </div>
                                </td>

                                {/* Amount */}
                                <td className="px-3 py-2">
                                    <div className="text-right font-bold text-green-700 text-sm">
                                        {(row.amount || 0).toFixed(2)}
                                    </div>
                                </td>

                                {/* Narration */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        value={row.Narration}
                                        onChange={(e) =>
                                            onChange(index, 'Narration', e.target.value)
                                        }
                                        placeholder="Narration"
                                        size="sm"
                                    />
                                </td>

                                {/* Cheque No */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        value={row.chequeNo}
                                        onChange={(e) =>
                                            onChange(index, 'chequeNo', e.target.value)
                                        }
                                        placeholder="CHK001"
                                        size="sm"
                                    />
                                </td>

                                {/* Cheque Date */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        type="date"
                                        value={row.chequeDate || ''}
                                        onChange={(e) =>
                                            onChange(
                                                index,
                                                'chequeDate',
                                                e.target.value
                                            )
                                        }
                                        size="sm"
                                    />
                                </td>

                                {/* Remove */}
                                <td className="px-3 py-2 text-center">
                                    <button
                                        type="button"
                                        onClick={() => onRemove(index)}
                                        disabled={rows.length <= 1}
                                        className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                        title="Remove row"
                                    >
                                        <svg
                                            className="w-4 h-4"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                            />
                                        </svg>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add row button */}
            <div className="px-4 py-3 border-t border-gray-100">
                <button
                    type="button"
                    onClick={onAdd}
                    className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors"
                >
                    <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 4v16m8-8H4"
                        />
                    </svg>
                    Add Row
                </button>
            </div>
        </div>
    )
}

// ────────────────────────────────────────────────────────────────────
// Main Grid Component
// ────────────────────────────────────────────────────────────────────
const ReceivableVoucherGrid = ({
    receivableDetails,
    onReceivableDetailChange,
    onAddReceivableRow,
    onRemoveReceivableRow,
    errors,
    dropdownOptions,
    totalTax,
    totalAmount,
}) => {
    return (
        <div className="bg-white shadow-sm border border-gray-200 rounded-lg">
            {/* ── Receivable Details Table ───────────────────────────── */}
            <ReceivableDetailsTable
                rows={receivableDetails}
                onChange={onReceivableDetailChange}
                onAdd={onAddReceivableRow}
                onRemove={onRemoveReceivableRow}
                errors={errors}
                dropdownOptions={dropdownOptions}
            />

            {/* ── Totals ──────────────────────────────────────────── */}
            <TotalsBar totalTax={totalTax} totalAmount={totalAmount} />
        </div>
    )
}

export default React.memo(ReceivableVoucherGrid)