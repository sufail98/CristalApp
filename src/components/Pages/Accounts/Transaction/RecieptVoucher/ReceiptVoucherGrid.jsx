import React from 'react'
import Dropdown from '../../../../Common/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'

// ────────────────────────────────────────────────────────────────────
// Totals Bar
// ────────────────────────────────────────────────────────────────────
const TotalsBar = ({ totalAmount }) => (
    <div className="flex items-center justify-end gap-2 p-4 bg-gray-50 rounded-b-xl border-t border-gray-200">
        <span className="text-lg font-semibold text-gray-800">
            Total Amount :
        </span>
        <span className="text-2xl font-bold text-red-600">
            {totalAmount.toFixed(2)}
        </span>
    </div>
)

// ────────────────────────────────────────────────────────────────────
// Receipt Details Table
// ────────────────────────────────────────────────────────────────────
const ReceiptDetailsTable = ({
    rows,
    onChange,
    onAdd,
    onRemove,
    errors,
    dropdownOptions,
}) => {
    const { ledgerOptions } = dropdownOptions

    return (
        <div>
            <div className="">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-gray-100 text-gray-600 uppercase text-xs tracking-wider">
                            <th className="px-3 py-3 text-left w-10">sl</th>
                            <th className="px-3 py-3 text-left min-w-[180px]">
                                Ledger Name
                            </th>
                            <th className="px-3 py-3 text-right w-32">
                                Amount
                            </th>
                            <th className="px-3 py-3 text-left min-w-[120px]">
                                Cheque No
                            </th>
                            <th className="px-3 py-3 text-left w-40">
                                Cheque Date
                            </th>
                            <th className="px-3 py-3 text-left min-w-[160px]">
                                Narration
                            </th>
                            <th className="px-3 py-3 text-center w-16">
                                Action
                            </th>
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
                                        placeholder="Select Ledger"
                                        searchable
                                        size="sm"
                                        error={errors[`rd_${index}_ledgerId`]}
                                    />
                                </td>

                                {/* Amount */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        type="number"
                                        value={row.amount}
                                        onChange={(e) =>
                                            onChange(
                                                index,
                                                'amount',
                                                e.target.value
                                            )
                                        }
                                        placeholder="0.00"
                                        size="sm"
                                        className="text-right"
                                        error={errors[`rd_${index}_amount`]}
                                    />
                                </td>

                                {/* Cheque No */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        value={row.chequeNo}
                                        onChange={(e) =>
                                            onChange(
                                                index,
                                                'chequeNo',
                                                e.target.value
                                            )
                                        }
                                        placeholder="Enter Cheque No"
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

                                {/* Narration */}
                                <td className="px-3 py-2">
                                    <TextInput
                                        value={row.Narration}
                                        onChange={(e) =>
                                            onChange(
                                                index,
                                                'Narration',
                                                e.target.value
                                            )
                                        }
                                        placeholder="Enter Narration"
                                        size="sm"
                                    />
                                </td>

                                {/* Remove */}
                                <td className="px-3 py-2 text-center">
                                    <button
                                        type="button"
                                        onClick={() => onRemove(index)}
                                        disabled={rows.length <= 1}
                                        className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50
                                                   rounded-md transition-colors disabled:opacity-30
                                                   disabled:cursor-not-allowed"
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
                                                d="M19 7l-.867 12.142A2 2 0 0116.138 
                                                   21H7.862a2 2 0 01-1.995-1.858L5 7m5 
                                                   4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 
                                                   1 0 00-1 1v3M4 7h16"
                                            />
                                        </svg>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Add Row button */}
            <div className="flex justify-end px-4 py-3 border-t border-gray-100">
                <button
                    type="button"
                    onClick={onAdd}
                    className="flex items-center gap-1.5 text-sm font-medium text-blue-600
                               hover:text-blue-800 transition-colors"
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
const ReceiptVoucherGrid = ({
    receiptDetails,
    onReceiptDetailChange,
    onAddReceiptRow,
    onRemoveReceiptRow,
    errors,
    dropdownOptions,
    totalAmount,
}) => {
    return (
        <div className="bg-white shadow-sm border border-gray-200">
            {/* ── Receipt Details Table ────────────────────────────── */}
            <ReceiptDetailsTable
                rows={receiptDetails}
                onChange={onReceiptDetailChange}
                onAdd={onAddReceiptRow}
                onRemove={onRemoveReceiptRow}
                errors={errors}
                dropdownOptions={dropdownOptions}
            />

            {/* ── Totals ──────────────────────────────────────────── */}
            <TotalsBar totalAmount={totalAmount} />
        </div>
    )
}

export default React.memo(ReceiptVoucherGrid)