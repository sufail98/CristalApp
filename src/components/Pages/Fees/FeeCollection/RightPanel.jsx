import React, { useState, useEffect } from 'react'
import axiosInstance from '../../../../utils/axiosConfig'
import { FaUser, FaHistory, FaUsers, FaChevronDown, FaChevronUp } from 'react-icons/fa'


/* ─── helpers ─────────────────────────────────────────────── */
const fmt = (n) =>
  parseFloat(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const Badge = ({ children, color = 'blue' }) => {
  const colors = {
    blue: 'bg-blue-100 text-blue-700',
    green: 'bg-green-100 text-green-700',
    red: 'bg-red-100 text-red-700',
    gray: 'bg-gray-100 text-gray-600',
  }
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${colors[color]}`}>
      {children}
    </span>
  )
}

/* pull first array out of any API response shape */
const extractArray = (raw) => {
  if (!raw) return []
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'object') {
    for (const val of Object.values(raw)) {
      if (Array.isArray(val)) return val
    }
  }
  return []
}

/* ─── Profile Tab ─────────────────────────────────────────── */
const ProfileTab = ({ studentData }) => {
  if (!studentData)
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2">
        <FaUser size={32} className="opacity-30" />
        <p className="text-sm">No student selected</p>
      </div>
    )

  const fields = [
    { label: 'Acc Year',       value: studentData?.AccYear       || studentData?.acc_year },
    { label: 'Gender',         value: studentData?.Gender        || studentData?.gender },
    { label: 'Father',         value: studentData?.FatherName    || studentData?.father_name },
    { label: 'Mother',         value: studentData?.MotherName    || studentData?.mother_name },
    { label: 'Class',          value: studentData?.Standard      || studentData?.standard },
    { label: 'Div',            value: studentData?.Division      || studentData?.division },
    { label: 'Concession',     value: studentData?.Concession    || studentData?.concession    || 'NA' },
    { label: 'Mobile No',      value: studentData?.MobileNo      || studentData?.mobile_no     || studentData?.mobile },
    { label: 'Vehicle',        value: studentData?.Vehicle       || studentData?.vehicle       || 'NA' },
    { label: 'Fare',           value: studentData?.Fare          || studentData?.fare          || 'NA' },
    { label: 'Route',          value: studentData?.Route         || studentData?.route         || 'NA' },
    { label: 'Boarding Point', value: studentData?.BoardingPoint || studentData?.boarding_point || 'NA' },
  ]

  return (
    <div className="p-2">
      <div className="flex items-center gap-3 mb-3 p-2 bg-blue-50 rounded-lg border border-blue-100">
        <div className="w-14 h-14 rounded-full bg-blue-200 flex items-center justify-center overflow-hidden shrink-0 border-2 border-blue-300">
          {studentData?.Image || studentData?.Photo || studentData?.photo ? (
            <img
              src={studentData.Image || studentData.Photo || studentData.photo}
              alt="Profile"
              className="w-full h-full object-cover"
              onError={(e) => { e.target.style.display = 'none' }}
            />
          ) : (
            <FaUser className="text-blue-400" size={24} />
          )}
        </div>
        <div>
          <p className="font-bold text-gray-800 text-sm leading-tight">
            {studentData?.Name || studentData?.name || '—'}
          </p>
          <p className="text-xs text-gray-500">
            {studentData?.Standard || studentData?.standard}{' '}
            {studentData?.Division || studentData?.division}
          </p>
          <p className="text-xs text-blue-600 font-medium">
            {studentData?.AdmNo || studentData?.adm_no || studentData?.Admno}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
        {fields.map(({ label, value }) => (
          <div key={label} className="bg-gray-50 rounded p-1.5 border border-gray-100">
            <p className="text-xs text-gray-400 leading-none mb-0.5">{label}</p>
            <p className="text-xs font-semibold text-gray-700 truncate">{value || 'NA'}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─── Fee History Tab ─────────────────────────────────────── */
const FeeHistoryTab = ({ studentData, history, loading, error }) => {
  const [expandedId, setExpandedId] = useState(null)

  if (!studentData)
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2">
        <FaHistory size={32} className="opacity-30" />
        <p className="text-sm">Select a student to view fee history</p>
      </div>
    )

  if (loading)
    return (
      <div className="flex items-center justify-center h-32 gap-2 text-gray-400">
        <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm">Loading history…</span>
      </div>
    )

  if (error)
    return <div className="p-4 text-center text-red-500 text-sm">{error}</div>

  if (!history.length)
    return (
      <div className="flex flex-col items-center justify-center h-32 text-gray-400 gap-1">
        <FaHistory size={28} className="opacity-30" />
        <p className="text-sm">No fee history found</p>
      </div>
    )

  // API response fields: FeePaymentMasterId, InvoiceNo, FDate, LedgerName,
  // FeeMonth, FeeHead, DueAmount, PaidAmount, TotalAmount, NetAmount,
  // GrandTotal, Balance, Discount, taxAmount, FloodCess, AccYear
  const grouped = history.reduce((acc, item) => {
    const key = item.FeePaymentMasterId || item.InvoiceNo || 'Other'
    if (!acc[key]) {
      acc[key] = {
        key,
        invoiceNo: item.InvoiceNo || key,
        date: item.FDate || '',                    // "18 Apr 2026" — already formatted
        cashBank: item.LedgerName || '',
        grandTotal: parseFloat(item.GrandTotal || item.TotalAmount || 0),
        totalPaid: 0,
        balance: parseFloat(item.Balance || 0),
        details: [],
      }
    }
    acc[key].totalPaid += parseFloat(item.PaidAmount || 0)
    acc[key].details.push(item)
    return acc
  }, {})

  const receipts = Object.values(grouped)
  const grandPaid = receipts.reduce((s, r) => s + r.totalPaid, 0)

  return (
    <div className="p-2 space-y-2">
      <div className="flex items-center justify-between bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
        <span className="text-xs font-semibold text-blue-700">Total Paid</span>
        <span className="text-sm font-bold text-blue-800">₹ {fmt(grandPaid)}</span>
      </div>

      {receipts.map((receipt) => {
        const isOpen = expandedId === receipt.key
        return (
          <div key={receipt.key} className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
            <button
              className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors"
              onClick={() => setExpandedId(isOpen ? null : receipt.key)}
            >
              <div className="text-left">
                <p className="text-xs font-bold text-gray-700">Receipt #{receipt.invoiceNo}</p>
                <p className="text-xs text-gray-400">{receipt.date || '—'}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-green-700">₹ {fmt(receipt.totalPaid)}</span>
                {isOpen
                  ? <FaChevronUp size={10} className="text-gray-400" />
                  : <FaChevronDown size={10} className="text-gray-400" />}
              </div>
            </button>

            {isOpen && (
              <div className="divide-y divide-gray-100">
                {receipt.cashBank && (
                  <div className="px-3 py-1.5 bg-blue-50 text-xs text-blue-600 font-medium">
                    Via: {receipt.cashBank}
                  </div>
                )}
                {receipt.details.map((d, i) => (
                  <div key={i} className="px-3 py-1.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium text-gray-700">
                        {d.FeeHead || d.LedgerName || '—'}
                      </p>
                      <p className="text-xs text-gray-400">{d.FeeMonth || ''}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-green-700">
                        ₹ {fmt(d.PaidAmount)}
                      </p>
                      {parseFloat(d.DueAmount || 0) > 0 && (
                        <p className="text-xs text-gray-400">
                          Due: ₹ {fmt(d.DueAmount)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
                {/* Receipt footer totals */}
                <div className="px-3 py-2 bg-gray-50 flex justify-between">
                  <span className="text-xs text-gray-500">Balance</span>
                  <span className={`text-xs font-bold ${receipt.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    ₹ {fmt(receipt.balance)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ─── Relatives Tab ───────────────────────────────────────── */
const RelativesTab = ({ studentData, relatives, loading, error }) => {
  if (!studentData)
    return (
      <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2">
        <FaUsers size={32} className="opacity-30" />
        <p className="text-sm">Select a student to view relatives</p>
      </div>
    )

  if (loading)
    return (
      <div className="flex items-center justify-center h-32 gap-2 text-gray-400">
        <div className="w-5 h-5 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm">Loading relatives…</span>
      </div>
    )

  if (error)
    return <div className="p-4 text-center text-red-500 text-sm">{error}</div>

  if (!relatives.length)
    return (
      <div className="flex flex-col items-center justify-center h-32 text-gray-400 gap-1">
        <FaUsers size={28} className="opacity-30" />
        <p className="text-sm">No relatives found</p>
      </div>
    )

  // Group by Standard (class)
  const grouped = relatives.reduce((acc, r) => {
    const key = r.Standard || r.standard || 'Unknown'
    if (!acc[key]) acc[key] = []
    acc[key].push(r)
    return acc
  }, {})

  // Sort groups by OrderNo if present
  const sortedGroups = Object.entries(grouped).sort(([, a], [, b]) => {
    const orderA = parseInt(a[0]?.OrderNo || 99)
    const orderB = parseInt(b[0]?.OrderNo || 99)
    return orderA - orderB
  })

  return (
    <div className="p-2 space-y-2">
      <div className="flex items-center justify-between bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2">
        <span className="text-xs font-semibold text-indigo-700">Related Students</span>
        <Badge color="blue">{relatives.length}</Badge>
      </div>

      {sortedGroups.map(([className, members]) => (
        <div key={className} className="border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
          <div className="px-3 py-2 bg-indigo-50 border-b border-indigo-100">
            <p className="text-xs font-bold text-indigo-800 flex items-center gap-1">
              <FaUsers size={10} /> {className}
            </p>
          </div>
          <div className="divide-y divide-gray-100">
            {members.map((m, i) => {
              const name     = m.Name     || m.name     || m.StudentName || '—'
              const admno    = m.AdmNo    || m.adm_no   || m.Admno       || ''
              const division = m.Division || m.division || ''
              const due      = parseFloat(m.DueAmount || m.due_amount || m.Balance || 0)
              return (
                <div key={i} className="px-3 py-2 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-700">{name}</p>
                    <p className="text-xs text-gray-400">
                      {admno}{division && ` · ${division}`}
                    </p>
                  </div>
                  <div className="text-right">
                    {due > 0 ? (
                      <>
                        <p className="text-xs font-semibold text-red-600">₹ {fmt(due)}</p>
                        <p className="text-xs text-gray-400">Due</p>
                      </>
                    ) : (
                      <Badge color="green">Clear</Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ─── Main RightPanel ─────────────────────────────────────── */
const TABS = [
  { id: 'profile',   label: 'Profile',     icon: FaUser    },
  { id: 'history',   label: 'Fee History', icon: FaHistory },
  { id: 'relatives', label: 'Relatives',   icon: FaUsers   },
]

// admno is passed from formData.Admno in parent — studentData does not contain adm no
const RightPanel = ({ studentData, accYear, admno }) => {
  const [activeTab, setActiveTab] = useState('profile')

  const [history,          setHistory]          = useState([])
  const [historyLoading,   setHistoryLoading]   = useState(false)
  const [historyError,     setHistoryError]     = useState(null)

  const [relatives,        setRelatives]        = useState([])
  const [relativesLoading, setRelativesLoading] = useState(false)
  const [relativesError,   setRelativesError]   = useState(null)

  useEffect(() => {
    const accYearVal = accYear || studentData?.AccYear || studentData?.acc_year || ''
    const divId      = studentData?.DivisionId  || studentData?.division_id  || 0
    const standardId = studentData?.StandardId  || studentData?.standard_id  || 0

    if (!admno) {
      setHistory([])
      setRelatives([])
      return
    }

    setActiveTab('profile')

    // Fee History
    ;(async () => {
      setHistoryLoading(true)
      setHistoryError(null)
      try {
        const res = await axiosInstance.post('fee-history', {
          accyear: accYearVal,
          admno,
          mode: 'Very Detailed',
        })
        setHistory(extractArray(res.data?.data ?? res.data))
      } catch (err) {
        setHistoryError(err?.response?.data?.message || err?.message || 'Failed to load fee history')
      } finally {
        setHistoryLoading(false)
      }
    })()

    // Relatives
    ;(async () => {
      setRelativesLoading(true)
      setRelativesError(null)
      try {
        const res = await axiosInstance.post('students-relative-report', {
          accyear:    accYearVal,
          divId,
          standardId,
        })
        setRelatives(extractArray(res.data?.data ?? res.data))
      } catch (err) {
        setRelativesError(err?.response?.data?.message || err?.message || 'Failed to load relative data')
      } finally {
        setRelativesLoading(false)
      }
    })()

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admno, studentData, accYear])

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      <div className="bg-[#0f2a4a] px-3 py-2.5">
        <h3 className="text-white font-bold text-sm tracking-wide">Student Profile</h3>
      </div>

      <div className="flex border-b border-gray-200 bg-gray-50">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold transition-colors border-b-2 ${
              activeTab === id
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Icon size={11} />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      <div className="overflow-y-auto flex-1" style={{ maxHeight: 'calc(100vh - 160px)' }}>
        {activeTab === 'profile' && <ProfileTab studentData={studentData} />}

        {activeTab === 'history' && (
          <FeeHistoryTab
            studentData={studentData}
            history={history}
            loading={historyLoading}
            error={historyError}
          />
        )}

        {activeTab === 'relatives' && (
          <RelativesTab
            studentData={studentData}
            relatives={relatives}
            loading={relativesLoading}
            error={relativesError}
          />
        )}
      </div>
    </div>
  )
}

export default RightPanel
