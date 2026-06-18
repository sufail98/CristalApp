import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../Common/Navbar'
import apps from '../../../utils/menuData'
import { useDispatch, useSelector } from 'react-redux'
import axiosInstance from '../../../utils/axiosConfig'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'

// ── Recharts imports ───────────────────────────────────────
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { fetchAccYears } from '../../../redux/slice/accYearSlice'

// ── Animated counter hook ──────────────────────────────────
const useCounter = (target, duration = 1200, delay = 0) => {
  const [count, setCount] = useState(0)
  useEffect(() => {
    const timer = setTimeout(() => {
      const start = performance.now()
      const step = (now) => {
        const progress = Math.min((now - start) / duration, 1)
        const ease = 1 - Math.pow(1 - progress, 3)
        setCount(Math.floor(ease * target))
        if (progress < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }, delay)
    return () => clearTimeout(timer)
  }, [target, duration, delay])
  return count
}

// ── Stat Card ──────────────────────────────────────────────
const StatCard = ({ icon, label, value, sub, bgColor, iconBg, textColor, delay, trend, prefix = '' }) => {
  const count = useCounter(value, 1000, delay)
  return (
    <div className={`${bgColor} rounded-2xl p-4 sm:p-5 flex items-center gap-3 sm:gap-4 shadow-sm hover:shadow-md transition-shadow min-w-0`}>
      <div className={`${iconBg} w-11 h-11 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-xl sm:text-2xl flex-shrink-0`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-xl sm:text-2xl font-bold ${textColor}`}>
          {prefix}{count.toLocaleString()}
        </div>
        <div className={`text-xs sm:text-sm font-medium ${textColor} opacity-80 truncate`}>{label}</div>
        {sub && <div className={`text-xs ${textColor} opacity-60 mt-0.5 truncate`}>{sub}</div>}
      </div>
      {trend !== undefined && (
        <div className={`text-xs font-bold px-2 py-1 rounded-lg flex-shrink-0 ${trend > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </div>
      )}
    </div>
  )
}

// ── Loading Skeleton ───────────────────────────────────────
const SkeletonLoader = ({ type = 'bar' }) => {
  if (type === 'bar') {
    const heights = [40, 55, 65, 75, 85, 95, 110, 120, 20, 30, 45, 60]
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-1 sm:gap-2 h-40 w-full">
          {heights.map((h, i) => (
            <div key={i} className="flex flex-col items-center gap-1 flex-1 min-w-0">
              <div className="w-full bg-slate-200 rounded-t-md animate-pulse" style={{ height: `${h}px` }} />
            </div>
          ))}
        </div>
        <div className="flex gap-1 sm:gap-2 w-full">
          {heights.map((_, i) => (
            <div key={i} className="flex-1 h-2.5 bg-slate-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
    )
  }
  if (type === 'donut') {
    return (
      <div className="flex items-center gap-4">
        <div className="w-32 h-32 bg-slate-200 rounded-full animate-pulse flex-shrink-0" />
        <div className="flex flex-col gap-3 flex-1">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
    )
  }
  if (type === 'progress') {
    return (
      <div className="flex flex-col gap-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="space-y-1.5">
            <div className="h-3 w-28 bg-slate-200 rounded animate-pulse" />
            <div className="h-2 w-full bg-slate-200 rounded-full animate-pulse" />
          </div>
        ))}
      </div>
    )
  }
}

// ── Bar Chart (Recharts) ──────────────────────────────────
const BarChartComponent = ({ data }) => {
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg text-xs shadow-lg">
          <div className="font-semibold">{label}</div>
          <div className="text-slate-200">{parseFloat(payload[0].value).toLocaleString()}</div>
        </div>
      )
    }
    return null
  }

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart
        data={data}
        margin={{ top: 16, right: 4, left: -28, bottom: 0 }}
      >
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#94a3b8' }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          content={<CustomTooltip />}
          cursor={{ fill: 'rgba(148,163,184,0.08)' }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {data.map((_, i) => (
            <Cell
              key={i}
              fill="#10b981"
              opacity={0.7 + (i / Math.max(data.length, 1)) * 0.3}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Donut Chart (SVG) ──────────────────────────────────────
const DonutChart = ({ segments, centerLabel = 'TOTAL' }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  let cumulative = 0
  const r = 52, cx = 64, cy = 64, strokeW = 16
  const circumference = 2 * Math.PI * r
  return (
    <svg width="128" height="128" viewBox="0 0 128 128" className="flex-shrink-0">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={strokeW} />
      {total === 0 ? (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e2e8f0" strokeWidth={strokeW} />
      ) : (
        segments.map((seg, i) => {
          const pct = seg.value / total
          const rotation = (cumulative / total) * 360 - 90
          cumulative += seg.value
          return (
            <circle
              key={i} cx={cx} cy={cy} r={r}
              fill="none" stroke={seg.color} strokeWidth={strokeW}
              strokeDasharray={`${circumference * pct} ${circumference * (1 - pct)}`}
              transform={`rotate(${rotation} ${cx} ${cy})`}
            />
          )
        })
      )}
      <text x={cx} y={cy - 5} textAnchor="middle" fontSize="16" fontWeight="700" fill="#1e293b">
        {total.toLocaleString()}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#94a3b8">{centerLabel}</text>
    </svg>
  )
}

// ── Progress Bar ───────────────────────────────────────────
const ProgressBar = ({ label, collected, total, color }) => {
  const pct = total > 0 ? Math.min((collected / total) * 100, 100) : 0
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-600 font-medium">{label}</span>
        <span className="text-xs text-slate-400">{collected} / {total} students</span>
      </div>
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ── Main Dashboard ─────────────────────────────────────────
const FeesDashboard = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true' 
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/fees/dashboard')
  const { accYears } = useSelector((state) => state.accYear)
  const dispatch = useDispatch()
  useEffect(()=>{
    dispatch(fetchAccYears(1))
  },[dispatch])
  
  const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0];

   const { canView, message, loading: permLoading, fetched: permFetched } = usePermission("feesdashboard")
  

  const [loading, setLoading] = useState(false)

  const [summary, setSummary] = useState({
    feecollected: 0,
    currentdaycollection: 0,
    currentdayfeecount: 0,
    defaulters: 0,
    concessions: 0,
  })
  const [monthlyData, setMonthlyData] = useState(
    ['Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec','Jan','Feb','Mar'].map(l => ({ label: l, value: 0 }))
  )
  const [feeTypeSegments, setFeeTypeSegments] = useState([
    { label: 'Tuition Fee',   value: 0, color: '#3b82f6' },
    { label: 'Transport Fee', value: 0, color: '#10b981' },
    { label: 'Lab / Library', value: 0, color: '#f59e0b' },
    { label: 'Exam Fee',      value: 0, color: '#ef4444' },
    { label: 'Misc / Others', value: 0, color: '#8b5cf6' },
  ])
  const [classCollection, setClassCollection] = useState([])
  const [recentTransactions, setRecentTransactions] = useState([])
  const [paymentModes, setPaymentModes] = useState([
    { label: 'Cash',   value: 0, icon: '💵' },
    { label: 'Online', value: 0, icon: '🌐' },
    { label: 'Cheque', value: 0, icon: '📄' },
    { label: 'UPI',    value: 0, icon: '📱' },
  ])

  // ── Fetch fees dashboard data ──────────────────────────────
  useEffect(() => {
    if (!activeYear) return
    setLoading(true)

    axiosInstance
      .get(`fees-dashboard/${activeYear.AccYear}`)
      .then((res) => {
        console.log('Fees Dashboard API Response:', res.data)
        const d = res.data

        // ── Summary stats ──────────────────────────────────
        const collected   = parseFloat(d.feecollected || 0)
        const dayTotal    = parseFloat(d.currentdaycollection || 0)
        const feeCountObj  = d.currentdayfeecount?.[0] || {}
        const dayCount     = feeCountObj.count
                          ?? feeCountObj.TotalCount
                          ?? feeCountObj.total_count
                          ?? feeCountObj.feecount
                          ?? feeCountObj.fee_count
                          ?? feeCountObj.totalCount
                          ?? 0

        setSummary({
          feecollected:        Math.round(collected),
          currentdaycollection: Math.round(dayTotal),
          currentdayfeecount:  dayCount,
          defaulters:          d.defaulters ?? 0,
          concessions:         d.concessions ?? 0,
        })

        // ── Monthly collection ─────────────────────────────
        // Expected fields: MonthName / month_name, Amount / amount / total
        if (d.monthwisecollection?.length) {
          // API fields: month_no, month_name, total_paid
          // Sort by month_no so academic year runs Apr→Mar
          const sorted = [...d.monthwisecollection].sort((a, b) => {
            const order = [4,5,6,7,8,9,10,11,12,1,2,3]
            return order.indexOf(a.month_no) - order.indexOf(b.month_no)
          })
          setMonthlyData(
            sorted.map(m => ({
              label: m.month_name || m.MonthName || m.Month || m.month || '',
              value: parseFloat(m.total_paid || m.Amount || m.amount || m.TotalAmount || m.total || 0),
            }))
          )
        }

        // ── Fee type breakdown ─────────────────────────────
        // Expected fields: FeeType / fee_type, Amount / amount
        if (d.feetypebreakdown?.length) {
          const palette = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#06b6d4']
          setFeeTypeSegments(
            d.feetypebreakdown.map((ft, i) => ({
              label: ft.ledgerName || ft.FeeType || ft.fee_type || ft.type || `Type ${i + 1}`,
              value: parseFloat(ft.total_amount || ft.Amount || ft.amount || 0),
              color: palette[i % palette.length],
            }))
          )
        }

        // ── Class-wise collection (paid vs total) ──────────
        // API: { section, total_students, paid_students }
        const sectionColors = ['bg-blue-500','bg-emerald-500','bg-amber-500','bg-red-500','bg-violet-500','bg-pink-500']
        if (d.classwisemonthlycollection?.length) {
          const cleaned = d.classwisemonthlycollection.map((c, i) => ({
            label:     c.section ? `Section ${c.section}` : 'Unassigned',
            collected: c.paid_students   ?? 0,
            total:     c.total_students  ?? 0,
            color:     sectionColors[i % sectionColors.length],
          }))
          setClassCollection(cleaned)
        }

        // ── Recent transactions ────────────────────────────
        // Expected fields: ReceiptNo, Name/StudentName, Class, Amount, Date/PaymentDate, Status
        if (d.recenttransactions?.length) {
          setRecentTransactions(d.recenttransactions.slice(0, 4))
        }

        // ── Payment modes ──────────────────────────────────
        // Expected fields from currentdayfeecount or a paymentmodes array
        if (d.paymentmodes?.length) {
          const icons = { Cash: '💵', Online: '🌐', Cheque: '📄', UPI: '📱' }
          setPaymentModes(
            d.paymentmodes.map(pm => ({
              label: pm.Mode || pm.mode || pm.PaymentMode || '',
              value: parseFloat(pm.Amount || pm.amount || 0),
              icon:  icons[pm.Mode || pm.mode] || '💳',
            }))
          )
        }
      })
      .catch((err) => console.error('Failed to fetch fees dashboard:', err))
      .finally(() => setLoading(false))
  }, [accYears])

  // ── Derived totals ─────────────────────────────────────────
  const totalStudents = classCollection.reduce((s, c) => s + c.total, 0)
  const totalPaid     = classCollection.reduce((s, c) => s + c.collected, 0)
  const overallPct    = totalStudents > 0 ? Math.round((totalPaid / totalStudents) * 100) : 0

  const statusStyle = {
    paid:    'bg-emerald-100 text-emerald-700',
    pending: 'bg-amber-100 text-amber-700',
    overdue: 'bg-red-100 text-red-700',
    partial: 'bg-blue-100 text-blue-700',
    Paid:    'bg-emerald-100 text-emerald-700',
    Pending: 'bg-amber-100 text-amber-700',
    Overdue: 'bg-red-100 text-red-700',
    Partial: 'bg-blue-100 text-blue-700',
  }

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <div className="overflow-x-hidden w-full bg-slate-50 min-h-screen">
      {!isEmbedded && <Navbar menus={menus} pageTitle={t('apps.fees')} appIcon={appData?.icon} />}
      {canView ? (

      <div className="w-full box-border p-2">

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-2 gap-3 sm:gap-4 mb-6">
          <StatCard
            icon="💰" label="Total Collected"     value={summary.feecollected}
            sub="This academic year"               bgColor="bg-emerald-600" iconBg="bg-emerald-500"
            textColor="text-white" delay={0}
          />
          <StatCard
            icon="📅" label="Today's Collection"  value={summary.currentdaycollection}
            sub={`${summary.currentdayfeecount} receipt(s)`}
            bgColor="bg-blue-600"    iconBg="bg-blue-500"
            textColor="text-white"   delay={100}
          />
          {/* <StatCard
            icon="🚫" label="Defaulters"           value={summary.defaulters}
            sub="Overdue > 30 days"               bgColor="bg-red-500"   iconBg="bg-red-400"
            textColor="text-white"   delay={200}
          />
          <StatCard
            icon="🎓" label="Concessions"          value={summary.concessions}
            sub="Active waivers"                  bgColor="bg-violet-500" iconBg="bg-violet-400"
            textColor="text-white"   delay={300}
          /> */}
        </div>

        {/* ── Row 2: Monthly Collection + Fee Type Breakdown ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

          {/* Monthly collection bar chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">Monthly Collection</h2>
                <p className="text-xs text-slate-400">{activeYear?.AccYear || '—'}</p>
              </div>
              <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium flex-shrink-0">
                {summary.feecollected.toLocaleString()} total
              </span>
            </div>
            {loading
              ? <SkeletonLoader type="bar" />
              : <BarChartComponent data={monthlyData} />
            }
          </div>

          {/* Fee type donut */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Fee Type Breakdown</h2>
            <p className="text-xs text-slate-400 mb-4">Collection by category</p>
            {loading ? (
              <SkeletonLoader type="donut" />
            ) : (
              <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                <DonutChart segments={feeTypeSegments} centerLabel="COLLECTED" />
                <div className="flex flex-col gap-2 flex-1 min-w-0">
                  {feeTypeSegments.map((seg, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: seg.color }} />
                        <span className="text-xs text-slate-600 truncate">{seg.label}</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-700 flex-shrink-0">
                        {seg.value > 0 ? `${seg.value.toLocaleString()}` : '0'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Row 3: Collection by Class + Payment Modes ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

          {/* Class-wise paid vs total students */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">Collection by Section</h2>
                <p className="text-xs text-slate-400">Paid students vs total</p>
              </div>
              <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium flex-shrink-0">
                {overallPct}% overall
              </span>
            </div>
            {loading ? (
              <SkeletonLoader type="progress" />
            ) : classCollection.length > 0 ? (
              <div className="flex flex-col gap-4">
                {classCollection.map((item, i) => (
                  <ProgressBar
                    key={i}
                    label={item.label}
                    collected={item.collected}
                    total={item.total}
                    color={item.color}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 text-center py-6">No section data available</p>
            )}
          </div>

          {/* Payment modes + today's summary */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            {/* <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Payment Modes</h2>
            <p className="text-xs text-slate-400 mb-4">Today's collection split</p> */}
            {/* <div className="grid grid-cols-2 gap-3">
              {paymentModes.map((mode, i) => (
                <div key={i} className="bg-slate-50 rounded-xl p-3 text-center hover:bg-slate-100 transition-colors">
                  <div className="text-2xl mb-1">{mode.icon}</div>
                  <div className="text-lg font-bold text-slate-800">{mode.value.toLocaleString()}</div>
                  <div className="text-xs text-slate-400 font-medium">{mode.label}</div>
                </div>
              ))}
            </div> */}
            {/* Today's summary */}
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl">
                <div>
                  <div className="text-xs text-emerald-600 font-medium">Today's Collection</div>
                  <div className="text-lg font-bold text-emerald-700">
                    {summary.currentdaycollection.toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-400 font-medium">Receipts</div>
                  <div className="text-lg font-bold text-slate-700">{summary.currentdayfeecount}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Row 4: Recent Transactions + Pending Tasks ── */}
        <div className="grid grid-cols-1 gap-3 sm:gap-4">

          {/* Recent transactions table */}
          <div className="w-full bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800">Recent Transactions</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[560px]">
                <thead>
                  <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Receipt #</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Student</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Class</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Amount</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Date</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-4 sm:px-5 py-8 text-center text-slate-400 text-sm">
                        No recent transactions
                      </td>
                    </tr>
                  ) : (
                    recentTransactions.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-4 sm:px-5 py-3 text-slate-400 font-mono text-xs">
                          {row.ReceiptNo || row.receiptno || row.receipt || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 font-medium text-slate-800 whitespace-nowrap">
                          {row.Name || row.student || row.name || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-500">
                          {row.Class || row.class || row.ClassName || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-700 font-semibold">
                          {parseFloat(row.Amount || row.amount || 0).toLocaleString()}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                          {row.Date || row.PaymentDate || row.date
                            ? new Date(row.Date || row.PaymentDate || row.date).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${statusStyle[row.Status || row.status] || 'bg-slate-100 text-slate-600'}`}>
                            {row.Status || row.status || 'paid'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pending tasks + quick actions */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            {/* <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Pending Tasks</h2>
            <p className="text-xs text-slate-400 mb-4">Action items requiring attention</p> */}
            {/* <div className="flex flex-col gap-3">
              {[
                { text: 'Overdue fee reminders',    count: 0, color: 'bg-red-100 text-red-700'    },
                { text: 'Concession approvals',     count: 0, color: 'bg-amber-100 text-amber-700' },
                { text: 'Refund requests',          count: 0, color: 'bg-blue-100 text-blue-700'   },
                { text: 'Cheque clearance pending', count: 0, color: 'bg-purple-100 text-purple-700' },
              ].map((task, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer gap-3">
                  <span className="text-sm text-slate-700 font-medium leading-snug">{task.text}</span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${task.color}`}>{task.count}</span>
                </div>
              ))}
            </div> */}
            {/* Quick actions */}
            {/* <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-3">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '+ Collect Fee',  bg: 'bg-emerald-600 text-white'    },
                  { label: 'Fee Structure',  bg: 'bg-slate-100 text-slate-700'  },
                  { label: 'Defaulter List', bg: 'bg-slate-100 text-slate-700'  },
                  { label: 'Reports',        bg: 'bg-slate-100 text-slate-700'  },
                ].map((btn, i) => (
                  <button key={i} className={`${btn.bg} text-xs font-semibold py-2 px-3 rounded-xl hover:opacity-90 transition-opacity text-center`}>
                    {btn.label}
                  </button>
                ))}
              </div>
            </div> */}
          </div>

        </div>
      </div>
      ) : <NoAccess message={message.view} />}
    </div>
  )
}

export default FeesDashboard