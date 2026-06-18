// ─────────────────────────────────────────────────────────────
//  INSTALLATION
//  npm install recharts
//  or
//  yarn add recharts
// ─────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../Common/Navbar'
import apps from '../../../utils/menuData'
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
  PieChart,
  Pie,
  Label,
} from 'recharts'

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
const StatCard = ({ icon, label, value, sub, bgColor, iconBg, textColor, delay, trend, prefix }) => {
  const count = useCounter(value, 1000, delay)
  return (
    <div className={`${bgColor} rounded-2xl p-3 sm:p-4 lg:p-5 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow w-full`}>
      <div className={`${iconBg} w-10 h-10 sm:w-12 sm:h-12 lg:w-14 lg:h-14 rounded-xl flex items-center justify-center text-lg sm:text-xl lg:text-2xl flex-shrink-0`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-lg sm:text-xl lg:text-2xl font-bold ${textColor} leading-tight`}>
          {prefix && <span className="text-sm sm:text-base lg:text-lg">{prefix}</span>}
          {count.toLocaleString()}
        </div>
        <div className={`text-xs font-medium ${textColor} opacity-80 truncate mt-0.5`}>{label}</div>
        {sub && <div className={`text-[10px] sm:text-xs ${textColor} opacity-60 mt-0.5 truncate`}>{sub}</div>}
      </div>
      {/* {trend !== undefined && (
        <div className={`text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-1 rounded-lg flex-shrink-0 ${trend > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
        </div>
      )} */}
    </div>
  )
}

// ── Loading Skeleton ───────────────────────────────────────
const SkeletonLoader = ({ type = 'bar' }) => {
  if (type === 'bar') {
    const heights = [40, 55, 65, 75, 85, 95, 110, 120, 20, 30]
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-1 sm:gap-2 h-40 w-full">
          {heights.map((h, i) => (
            <div key={i} className="flex flex-col items-center gap-1 flex-1 min-w-0">
              <div
                className="w-full bg-slate-200 rounded-t-md animate-pulse"
                style={{ height: `${h}px` }}
              />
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
}

// ── Bar Chart (Recharts) ───────────────────────────────────
const BarChartComponent = ({ data }) => {
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg text-xs shadow-lg">
          <div className="font-semibold">{label}</div>
          <div className="text-slate-200">
            ₹{payload[0].value >= 1000
              ? `${(payload[0].value / 1000).toFixed(1)}k`
              : payload[0].value}
          </div>
        </div>
      )
    }
    return null
  }

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} margin={{ top: 16, right: 4, left: -28, bottom: 0 }}>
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
          tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {data.map((_, i) => (
            <Cell
              key={i}
              fill="#3b82f6"
              opacity={0.7 + (i / Math.max(data.length, 1)) * 0.3}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Donut Chart (Recharts) ─────────────────────────────────
const DonutChartComponent = ({ segments }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0)

  const CenterLabel = ({ viewBox }) => {
    if (!viewBox) return null
    const { cx, cy } = viewBox
    if (isNaN(cx) || isNaN(cy)) return null
    return (
      <>
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize={14} fontWeight="700" fill="#1e293b">
          {/* {total > 0 ? `${total}%` : '—'} */}
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize={9} fill="#94a3b8">
          INCOME
        </text>
      </>
    )
  }

  return (
    <PieChart width={128} height={128}>
      {/* Background track */}
      <Pie
        data={[{ value: 1 }]}
        cx={60} cy={60}
        innerRadius={44} outerRadius={60}
        startAngle={90} endAngle={-270}
        dataKey="value" strokeWidth={0}
        isAnimationActive={false}
      >
        <Cell fill="#f1f5f9" />
      </Pie>

      {/* Data ring */}
      <Pie
        data={segments.length > 0 && total > 0 ? segments : [{ value: 1, color: '#e2e8f0' }]}
        cx={60} cy={60}
        innerRadius={44} outerRadius={60}
        startAngle={90} endAngle={-270}
        dataKey="value" strokeWidth={0}
        paddingAngle={segments.length > 1 ? 2 : 0}
      >
        {(segments.length > 0 && total > 0 ? segments : [{ value: 1, color: '#e2e8f0' }]).map((seg, i) => (
          <Cell key={i} fill={seg.color} />
        ))}
        <Label content={<CenterLabel />} position="center" />
      </Pie>
    </PieChart>
  )
}

// ── Main Dashboard ─────────────────────────────────────────
const AccountDashboard = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true'
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/accounts/dashboard')

  const [loading, setLoading] = useState(false)
   const { canView, message, loading: permLoading, fetched: permFetched } = usePermission("accountsdashboard")

  // Monthly fee collection data
  const monthlyData = [
    { label: 'Jun', value: 0 },
    { label: 'Jul', value: 0 },
    { label: 'Aug', value: 0 },
    { label: 'Sep', value: 0 },
    { label: 'Oct', value: 0 },
    { label: 'Nov', value: 0 },
    { label: 'Dec', value: 0 },
    { label: 'Jan', value: 0 },
    { label: 'Feb', value: 0 },
    { label: 'Mar', value: 0 },
  ]

  // Income breakdown segments
  const incomeSegments = [
    { label: 'Tuition Fee',    value: 0, color: '#3b82f6' },
    { label: 'Transport Fee',  value: 0, color: '#10b981' },
    { label: 'Exam Fee',       value: 0, color: '#f59e0b' },
    { label: 'Lab & Activity', value: 0, color: '#ef4444' },
    { label: 'Miscellaneous',  value: 0, color: '#8b5cf6' },
  ]

  const recentTransactions = []

  const pendingTasks = [
    { text: 'Fee defaulters (30+ days)', count: 0, color: 'bg-red-100 text-red-700'       },
    { text: 'Receipts to be generated',  count: 0, color: 'bg-amber-100 text-amber-700'   },
    { text: 'Expense vouchers pending',  count: 0, color: 'bg-blue-100 text-blue-700'     },
    { text: 'Audit docs not uploaded',   count: 0, color: 'bg-purple-100 text-purple-700' },
  ]

  const statusStyle = {
    paid:    'bg-emerald-100 text-emerald-700',
    partial: 'bg-amber-100 text-amber-700',
    unpaid:  'bg-red-100 text-red-700',
  }

  const typeStyle = {
    receipt: 'bg-blue-50 text-blue-600',
    payment: 'bg-rose-50 text-rose-600',
  }

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  if (!canView) return <NoAccess message={message.view} />

  return (
    <div className="overflow-x-hidden w-full bg-slate-50 min-h-screen">
      {!isEmbedded && <Navbar menus={menus} pageTitle={t('apps.accounts')} appIcon={appData?.icon} />}

      <div className="w-full box-border p-2 sm:p-3 lg:p-4">

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-3 lg:gap-4 mb-4 sm:mb-5 lg:mb-6">
          <StatCard
            icon="💰" label="Total Collection"  value={0} prefix="₹"
            sub="This financial year"
            bgColor="bg-blue-600"    iconBg="bg-blue-500"    textColor="text-white"
            delay={0}   trend={11}
          />
          <StatCard
            icon="📤" label="Total Expenses"    value={0} prefix="₹"
            sub="Apr 2024 – Mar 2025"
            bgColor="bg-rose-500"    iconBg="bg-rose-400"    textColor="text-white"
            delay={100} trend={4}
          />
          <StatCard
            icon="⏳" label="Fee Due (Pending)" value={0} prefix="₹"
            sub="Across 89 students"
            bgColor="bg-amber-500"   iconBg="bg-amber-400"   textColor="text-white"
            delay={200} trend={-7}
          />
          <StatCard
            icon="📈" label="Net Surplus"       value={0} prefix="₹"
            sub="Collection – Expenses"
            bgColor="bg-emerald-500" iconBg="bg-emerald-400" textColor="text-white"
            delay={300} trend={15}
          />
        </div>

        {/* ── Row 2: Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-4 mb-4 sm:mb-5 lg:mb-6">

          {/* Monthly collection — Recharts BarChart */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-3 sm:p-4 lg:p-5 shadow-sm min-w-0">
            <div className="flex items-start sm:items-center justify-between mb-3 sm:mb-4 gap-2 flex-wrap">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">Monthly Fee Collection</h2>
                <p className="text-xs text-slate-400">Jun 2024 – Mar 2025</p>
              </div>
              <span className="text-xs bg-slate-100 text-slate-600 px-2.5 sm:px-3 py-1 rounded-full font-medium flex-shrink-0">
                24.31 L total
              </span>
            </div>
            {loading
              ? <SkeletonLoader type="bar" />
              : <BarChartComponent data={monthlyData} />
            }
          </div>

          {/* Income breakdown — Recharts DonutChart */}
          <div className="bg-white rounded-2xl p-3 sm:p-4 lg:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-0.5">Income Breakdown</h2>
            <p className="text-xs text-slate-400 mb-3 sm:mb-4">By fee category (%)</p>

            {loading ? (
              <SkeletonLoader type="donut" />
            ) : (
              <div className="flex items-center gap-3 sm:gap-4">
                <DonutChartComponent segments={incomeSegments} />
                <div className="flex flex-col gap-1.5 sm:gap-2 flex-1 min-w-0">
                  {incomeSegments.map((seg, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0" style={{ background: seg.color }} />
                        <span className="text-xs text-slate-600 truncate">{seg.label}</span>
                      </div>
                      {/* <span className="text-xs font-semibold text-slate-700 flex-shrink-0">{seg.value}%</span> */}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Row 3: Table + Tasks ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-3 lg:gap-4">

          {/* Recent transactions table */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
            <div className="flex items-center justify-between px-3 sm:px-4 lg:px-5 py-3 sm:py-4 border-b border-slate-100 gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800">Recent Transactions</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm" style={{ minWidth: '540px' }}>
                <thead>
                  <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                    <th className="px-3 sm:px-4 lg:px-5 py-3 text-left font-medium whitespace-nowrap">Ref No.</th>
                    <th className="px-3 sm:px-4 lg:px-5 py-3 text-left font-medium whitespace-nowrap">Description</th>
                    <th className="px-3 sm:px-4 lg:px-5 py-3 text-left font-medium whitespace-nowrap">Type</th>
                    <th className="px-3 sm:px-4 lg:px-5 py-3 text-left font-medium whitespace-nowrap">Amount</th>
                    <th className="px-3 sm:px-4 lg:px-5 py-3 text-left font-medium whitespace-nowrap">Date</th>
                    <th className="px-3 sm:px-4 lg:px-5 py-3 text-left font-medium whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentTransactions.length > 0 ? (
                    recentTransactions.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-3 sm:px-4 lg:px-5 py-3 text-slate-400 font-mono text-xs whitespace-nowrap">{row.id}</td>
                        <td className="px-3 sm:px-4 lg:px-5 py-3">
                          <div className="font-medium text-slate-800 text-sm whitespace-nowrap">{row.name}</div>
                          <div className="text-xs text-slate-400">{row.class}</div>
                        </td>
                        <td className="px-3 sm:px-4 lg:px-5 py-3">
                          <span className={`text-xs font-semibold px-2 sm:px-2.5 py-1 rounded-full capitalize ${typeStyle[row.type]}`}>
                            {row.type}
                          </span>
                        </td>
                        <td className="px-3 sm:px-4 lg:px-5 py-3 font-semibold text-slate-700 whitespace-nowrap">{row.amount}</td>
                        <td className="px-3 sm:px-4 lg:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">{row.date}</td>
                        <td className="px-3 sm:px-4 lg:px-5 py-3">
                          <span className={`text-xs font-semibold px-2 sm:px-2.5 py-1 rounded-full capitalize ${statusStyle[row.status]}`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="px-4 py-6 text-center text-slate-400 text-xs">
                        No recent transactions
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pending tasks */}
          <div className="bg-white rounded-2xl p-3 sm:p-4 lg:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-0.5">Pending Tasks</h2>
            <p className="text-xs text-slate-400 mb-3 sm:mb-4">Action items requiring attention</p>
            <div className="flex flex-col gap-2 sm:gap-3">
              {pendingTasks.map((task, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer gap-3"
                >
                  <span className="text-xs sm:text-sm text-slate-700 font-medium leading-snug">{task.text}</span>
                  <span className={`text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full flex-shrink-0 ${task.color}`}>
                    {task.count}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="mt-4 sm:mt-5 pt-3 sm:pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-2 sm:mb-3">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '+ New Receipt',  bg: 'bg-blue-600 text-white'      },
                  { label: 'Add Expense',    bg: 'bg-slate-100 text-slate-700' },
                  { label: 'Fee Defaulters', bg: 'bg-slate-100 text-slate-700' },
                  { label: 'Reports',        bg: 'bg-slate-100 text-slate-700' },
                ].map((btn, i) => (
                  <button
                    key={i}
                    className={`${btn.bg} text-xs font-semibold py-2 px-2 sm:px-3 rounded-xl hover:opacity-90 transition-opacity text-center`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
      
    </div>
  )
}

export default AccountDashboard