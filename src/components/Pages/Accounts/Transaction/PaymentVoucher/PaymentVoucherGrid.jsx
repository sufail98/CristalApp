import React, { useState } from 'react'
import Dropdown from '../../../../Common/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'

// ────────────────────────────────────────────────────────────────────
// Totals Bar
// ────────────────────────────────────────────────────────────────────
const TotalsBar = ({ totalAmount }) => (
    <div className="flex flex-wrap items-center gap-6 p-4 bg-gray-50 rounded-b-xl border-t border-gray-200">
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
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 
                               01-1.414 0l-4-4a1 1 0 011.414-1.414L8 
                               12.586l7.293-7.293a1 1 0 011.414 0z"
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
// Payment Details Table
// ────────────────────────────────────────────────────────────────────
const PaymentDetailsTable = ({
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
                            <th className="px-3 py-3 text-left w-10">
                                #
                            </th>
                            <th className="px-3 py-3 text-left min-w-[180px]">
                                Ledger *
                            </th>
                            <th className="px-3 py-3 text-right w-32">
                                Amount
                            </th>
                            <th className="px-3 py-3 text-left min-w-[160px]">
                                Narration
                            </th>
                            <th className="px-3 py-3 text-left min-w-[120px]">
                                Cheque No
                            </th>
                            <th className="px-3 py-3 text-left w-40">
                                Cheque Date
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
                                            onChange(
                                                index,
                                                'ledgerId',
                                                val
                                            )
                                        }
                                        placeholder="Select"
                                        searchable
                                        size="sm"
                                        error={
                                            errors[
                                                `pd_${index}_ledgerId`
                                            ]
                                        }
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
                                        error={
                                            errors[
                                                `pd_${index}_amount`
                                            ]
                                        }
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
                                        placeholder="Narration"
                                        size="sm"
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

            {/* Add row button */}
            <div className="px-4 py-3 border-t border-gray-100">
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
// Party Details Table
// ────────────────────────────────────────────────────────────────────
const PartyDetailsTable = ({
    rows,
    onChange,
    onAdd,
    onRemove,
    errors,
    dropdownOptions,
}) => {
    const { againstVoucherTypeOptions, referenceTypeOptions } =
        dropdownOptions

    return (
        <div>
            <div className="px-4 py-3 bg-gray-50 border-t border-b border-gray-200 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
                    Party Details
                </h3>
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
                    Add Party Row
                </button>
            </div>

            {rows.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-gray-400">
                    No party details added. Click "Add Party Row" to
                    add one.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 uppercase text-xs tracking-wider">
                                <th className="px-3 py-3 text-left w-10">
                                    #
                                </th>
                                <th className="px-3 py-3 text-left w-36">
                                    Date
                                </th>
                                <th className="px-3 py-3 text-left min-w-[160px]">
                                    Against Voucher Type
                                </th>
                                <th className="px-3 py-3 text-left min-w-[120px]">
                                    Against Voucher No
                                </th>
                                <th className="px-3 py-3 text-left min-w-[150px]">
                                    Reference Type
                                </th>
                                <th className="px-3 py-3 text-left min-w-[100px]">
                                    Reference No
                                </th>
                                <th className="px-3 py-3 text-right w-28">
                                    Amount
                                </th>
                                <th className="px-3 py-3 text-right w-28">
                                    Bill Amount
                                </th>
                                <th className="px-3 py-3 text-right w-24">
                                    Credit Period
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

                                    {/* Date */}
                                    <td className="px-3 py-2">
                                        <TextInput
                                            type="date"
                                            value={row.date || ''}
                                            onChange={(e) =>
                                                onChange(
                                                    index,
                                                    'date',
                                                    e.target.value
                                                )
                                            }
                                            size="sm"
                                        />
                                    </td>

                                    {/* Against Voucher Type */}
                                    <td className="px-3 py-2">
                                        <Dropdown
                                            options={
                                                againstVoucherTypeOptions
                                            }
                                            value={
                                                row.againstVoucherType
                                            }
                                            onChange={(val) =>
                                                onChange(
                                                    index,
                                                    'againstVoucherType',
                                                    val
                                                )
                                            }
                                            placeholder="Select type"
                                            searchable
                                            size="sm"
                                        />
                                    </td>

                                    {/* Against Voucher No */}
                                    <td className="px-3 py-2">
                                        <TextInput
                                            value={
                                                row.againstvoucherNo
                                            }
                                            onChange={(e) =>
                                                onChange(
                                                    index,
                                                    'againstvoucherNo',
                                                    e.target.value
                                                )
                                            }
                                            placeholder="SI-001"
                                            size="sm"
                                        />
                                    </td>

                                    {/* Reference Type */}
                                    <td className="px-3 py-2">
                                        <Dropdown
                                            options={
                                                referenceTypeOptions
                                            }
                                            value={row.referenceType}
                                            onChange={(val) =>
                                                onChange(
                                                    index,
                                                    'referenceType',
                                                    val
                                                )
                                            }
                                            placeholder="Select"
                                            searchable
                                            size="sm"
                                        />
                                    </td>

                                    {/* Reference No */}
                                    <td className="px-3 py-2">
                                        <TextInput
                                            value={row.referenceNo}
                                            onChange={(e) =>
                                                onChange(
                                                    index,
                                                    'referenceNo',
                                                    e.target.value
                                                )
                                            }
                                            placeholder="REF-001"
                                            size="sm"
                                        />
                                    </td>

                                    {/* Amount */}
                                    <td className="px-3 py-2">
                                        <TextInput
                                            type="number"
                                            value={row.Amount}
                                            onChange={(e) =>
                                                onChange(
                                                    index,
                                                    'Amount',
                                                    e.target.value
                                                )
                                            }
                                            placeholder="0.00"
                                            size="sm"
                                            className="text-right"
                                            error={
                                                errors[
                                                    `party_${index}_Amount`
                                                ]
                                            }
                                        />
                                    </td>

                                    {/* Bill Amount */}
                                    <td className="px-3 py-2">
                                        <TextInput
                                            type="number"
                                            value={row.BillAmount}
                                            onChange={(e) =>
                                                onChange(
                                                    index,
                                                    'BillAmount',
                                                    e.target.value
                                                )
                                            }
                                            placeholder="0.00"
                                            size="sm"
                                            className="text-right"
                                        />
                                    </td>

                                    {/* Credit Period */}
                                    <td className="px-3 py-2">
                                        <TextInput
                                            type="number"
                                            value={row.creditPeriod}
                                            onChange={(e) =>
                                                onChange(
                                                    index,
                                                    'creditPeriod',
                                                    e.target.value
                                                )
                                            }
                                            placeholder="0"
                                            size="sm"
                                            className="text-right"
                                        />
                                    </td>

                                    {/* Remove */}
                                    <td className="px-3 py-2 text-center">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onRemove(index)
                                            }
                                            className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50
                                                       rounded-md transition-colors"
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
            )}
        </div>
    )
}

// ────────────────────────────────────────────────────────────────────
// Main Grid Component
// ────────────────────────────────────────────────────────────────────
const PaymentVoucherGrid = ({
    paymentDetails,
    onPaymentDetailChange,
    onAddPaymentRow,
    onRemovePaymentRow,
    partyDetails,
    onPartyDetailChange,
    onAddPartyRow,
    onRemovePartyRow,
    errors,
    dropdownOptions,
    totalAmount,
}) => {
    return (
        <div className="bg-white shadow-sm border border-gray-200">
            {/* ── Payment Details Table ───────────────────────────── */}
            <PaymentDetailsTable
                rows={paymentDetails}
                onChange={onPaymentDetailChange}
                onAdd={onAddPaymentRow}
                onRemove={onRemovePaymentRow}
                errors={errors}
                dropdownOptions={dropdownOptions}
            />

            {/* ── Party Details Table ─────────────────────────────── */}
            {/* <PartyDetailsTable
                rows={partyDetails}
                onChange={onPartyDetailChange}
                onAdd={onAddPartyRow}
                onRemove={onRemovePartyRow}
                errors={errors}
                dropdownOptions={dropdownOptions}
            /> */}

            {/* ── Totals ──────────────────────────────────────────── */}
            <TotalsBar totalAmount={totalAmount} />
        </div>
    )
}

export default React.memo(PaymentVoucherGrid)