import React from 'react'
import Dropdown from '../../../../Common/Dropdown'
import TextInput from '../../../../Common/LayOut/Textinput'


// ────────────────────────────────────────────────────────────────────
// Totals Bar
// ────────────────────────────────────────────────────────────────────
const TotalsBar = ({ totalDebit, totalCredit, difference }) => (
  <div className="flex flex-wrap items-center gap-6 p-4 bg-gray-50 rounded-b-xl border-t border-gray-200">
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500">Total Debit:</span>
      <span className="text-sm font-bold text-green-700">
        {totalDebit.toFixed(2)}
      </span>
    </div>
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500">Total Credit:</span>
      <span className="text-sm font-bold text-red-700">
        {totalCredit.toFixed(2)}
      </span>
    </div>
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500">Difference:</span>
      <span
        className={`text-sm font-bold ${
          difference < 0.01 ? 'text-emerald-600' : 'text-red-600'
        }`}
      >
        {difference.toFixed(2)}
        {difference < 0.01 && (
          <svg
            className="inline-block w-4 h-4 ml-1"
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
        )}
      </span>
    </div>
  </div>
)

// ────────────────────────────────────────────────────────────────────
// Journal Details Table
// ────────────────────────────────────────────────────────────────────
const JournalDetailsTable = ({
  rows,
  onChange,
  onAdd,
  onRemove,
  errors,
  dropdownOptions,
}) => {
  const { ledgerOptions, currencyOptions, costCentreOptions, branchOptions } =
    dropdownOptions

  return (
    <div>
      <div className="">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-100 text-gray-600 uppercase text-xs tracking-wider">
              <th className="px-3 py-3 text-left w-10">#</th>
              <th className="px-3 py-3 text-left min-w-[180px]">Ledger *</th>
              <th className="px-3 py-3 text-right w-32">Debit</th>
              <th className="px-3 py-3 text-right w-32">Credit</th>
               <th className="px-3 py-3 text-left min-w-[160px]">Narration</th>
              <th className="px-3 py-3 text-left min-w-[120px]">Ref No</th>
              <th className="px-3 py-3 text-center w-16">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row, index) => (
              <tr
                key={index}
                className="hover:bg-blue-50/30 transition-colors"
              >
                {/* Line Index */}
                <td className="px-3 py-2 text-gray-400 font-medium">
                  {index + 1}
                </td>

                {/* Ledger */}
                <td className="px-3 py-2">
                  <Dropdown
                    options={ledgerOptions}
                    value={row.ledgerId}
                    onChange={(val) => onChange(index, 'ledgerId', val)}
                    placeholder="Select"
                    searchable
                    size="sm"
                    error={errors[`jd_${index}_ledgerId`]}
                  />
                </td>

                {/* Debit */}
                <td className="px-3 py-2">
                  <TextInput
                    type="number"
                    value={row.debit}
                    onChange={(e) =>
                      onChange(index, 'debit', e.target.value)
                    }
                    placeholder="0.00"
                    size="sm"
                    className="text-right"
                  />
                </td>

                {/* Credit */}
                <td className="px-3 py-2">
                  <TextInput
                    type="number"
                    value={row.credit}
                    onChange={(e) =>
                      onChange(index, 'credit', e.target.value)
                    }
                    placeholder="0.00"
                    size="sm"
                    className="text-right"
                  />
                </td>

              
                {/* Row Narration */}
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

                {/* Ref No */}
                <td className="px-3 py-2">
                  <TextInput
                    value={row.RefNo}
                    onChange={(e) =>
                      onChange(index, 'RefNo', e.target.value)
                    }
                    placeholder="Ref"
                    size="sm"
                  />
                </td>

                {/* Remove */}
                <td className="px-3 py-2 text-center">
                  <button
                    type="button"
                    onClick={() => onRemove(index)}
                    disabled={rows.length <= 2}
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
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
const JournalVoucherGrid = ({
  journalDetails,
  onJournalDetailChange,
  onAddJournalRow,
  onRemoveJournalRow,
  partyDetails,
  onPartyDetailChange,
  onAddPartyRow,
  onRemovePartyRow,
  errors,
  dropdownOptions,
  totalDebit,
  totalCredit,
  difference,
  activeTab,
  setActiveTab,
}) => {
  return (
    <div className="bg-white shadow-sm border border-gray-200 ">
    

      {/* ── Tab content ─────────────────────────────────────────── */}
      {activeTab === 'journal' && (
        <JournalDetailsTable
          rows={journalDetails}
          onChange={onJournalDetailChange}
          onAdd={onAddJournalRow}
          onRemove={onRemoveJournalRow}
          errors={errors}
          dropdownOptions={dropdownOptions}
        />
      )}

     

      {/* ── Totals ──────────────────────────────────────────────── */}
      <TotalsBar
        totalDebit={totalDebit}
        totalCredit={totalCredit}
        difference={difference}
      />
    </div>
  )
}

export default React.memo(JournalVoucherGrid)