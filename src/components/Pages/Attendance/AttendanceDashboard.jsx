import React, { useState, useEffect } from 'react'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../Common/Navbar'
import apps from '../../../utils/menuData'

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
const StatCard = ({ icon, label, value, sub, bgColor, iconBg, textColor, delay, trend }) => {
  const count = useCounter(value, 1000, delay)
  return (
    <div className={`${bgColor} rounded-2xl p-4 sm:p-5 flex items-center gap-3 sm:gap-4 shadow-sm hover:shadow-md transition-shadow min-w-0`}>
      <div className={`${iconBg} w-11 h-11 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-xl sm:text-2xl flex-shrink-0`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-xl sm:text-2xl font-bold ${textColor}`}>{count.toLocaleString()}</div>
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

// ── Bar Chart ──────────────────────────────────────────────
const BarChart = ({ data, color = 'bg-teal-500' }) => {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div className="flex items-end gap-1 sm:gap-2 h-36 w-full">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <span className="text-xs text-slate-500 font-medium hidden sm:block">{d.value}</span>
          <div
            className={`w-full ${color} rounded-t-md transition-all duration-700 hover:opacity-90`}
            style={{ height: `${(d.value / max) * 100}px`, opacity: 0.7 + (i / data.length) * 0.3 }}
          />
          <span className="text-xs text-slate-400 truncate w-full text-center">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

// ── Donut Chart (SVG) ──────────────────────────────────────
const DonutChart = ({ segments, centerLabel = 'TODAY' }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  let cumulative = 0
  const r = 52, cx = 64, cy = 64, strokeW = 16
  const circumference = 2 * Math.PI * r
  return (
    <svg width="128" height="128" viewBox="0 0 128 128" className="flex-shrink-0">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={strokeW} />
      {segments.map((seg, i) => {
        const pct = seg.value / (total || 1)
        const rotation = (cumulative / (total || 1)) * 360 - 90
        cumulative += seg.value
        return (
          <circle
            key={i} cx={cx} cy={cy} r={r}
            fill="none" stroke={seg.color} strokeWidth={strokeW}
            strokeDasharray={`${circumference * pct} ${circumference * (1 - pct)}`}
            transform={`rotate(${rotation} ${cx} ${cy})`}
          />
        )
      })}
      <text x={cx} y={cy - 5} textAnchor="middle" fontSize="18" fontWeight="700" fill="#1e293b">{total}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#94a3b8">{centerLabel}</text>
    </svg>
  )
}

// ── Main Dashboard ─────────────────────────────────────────
const AttendanceDashboard = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true'
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/attendance/dashboard')

  const { canView, message,canPost, canAdd, canEdit,
      loading: permLoading, fetched: permFetched } = usePermission("attendancedashboard")

  const monthlyData = [
    { label: 'Jun', value: 0 }, { label: 'Jul', value: 0 },
    { label: 'Aug', value: 0 }, { label: 'Sep', value: 0 },
    { label: 'Oct', value: 0 }, { label: 'Nov', value: 0 },
    { label: 'Dec', value: 0 }, { label: 'Jan', value: 0 },
    { label: 'Feb', value: 0 }, { label: 'Mar', value: 0 },
  ]

  const attendanceSegments = [
    { label: 'Present',  value: 0, color: '#10b981' },
    { label: 'Absent',   value: 0, color: '#ef4444' },
    { label: 'Late',     value: 0, color: '#f59e0b' },
    { label: 'On Leave', value: 0, color: '#3b82f6' },
    { label: 'Holiday',  value: 0, color: '#94a3b8' },
  ]

  const recentAbsentees = []

  const pendingTasks = [
    { text: 'Attendance not marked today',   count: 0, color: 'bg-red-100 text-red-700'      },
    { text: 'Leave requests pending',        count: 0, color: 'bg-amber-100 text-amber-700'  },
    { text: 'Late arrivals not regularised', count: 0, color: 'bg-blue-100 text-blue-700'    },
    { text: 'Monthly report not generated',  count: 0, color: 'bg-purple-100 text-purple-700'},
  ]

 const statusStyle = {
    absent:   'bg-red-100 text-red-700',
    late:     'bg-amber-100 text-amber-700',
    leave:    'bg-blue-100 text-blue-700',
    present:  'bg-emerald-100 text-emerald-700',
  }

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  // if (!canView) {
  //   return <NoAccess message={message.view} />
  // }

  return (
    <div className="overflow-x-hidden w-full bg-slate-50 min-h-screen">
      {!isEmbedded && <Navbar menus={menus} pageTitle={t('apps.attendance')} appIcon={appData?.icon} />}

   {canView ? (
       <div className="w-full box-border p-2">

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          <StatCard icon="🧑‍🎓" label="Present Today"    value={0} sub="All classes"        bgColor="bg-teal-600"    iconBg="bg-teal-500"    textColor="text-white" delay={0}   trend={3}  />
          <StatCard icon="🚫"  label="Absent Today"     value={0} sub="Across all classes"  bgColor="bg-red-500"     iconBg="bg-red-400"     textColor="text-white" delay={100} trend={-5} />
          <StatCard icon="🕐"  label="Late Arrivals"    value={0} sub="Marked late today"   bgColor="bg-amber-500"   iconBg="bg-amber-400"   textColor="text-white" delay={200} trend={-2} />
          <StatCard icon="📅"  label="On Leave"         value={0} sub="Approved leaves"     bgColor="bg-blue-500"    iconBg="bg-blue-400"    textColor="text-white" delay={300}            />
        </div>

        {/* ── Row 2: Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

          {/* Monthly attendance bar chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">Monthly Attendance Overview</h2>
                <p className="text-xs text-slate-400">Jun 2024 – Mar 2025</p>
              </div>
              <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium flex-shrink-0">0 days</span>
            </div>
            <BarChart data={monthlyData} color="bg-teal-500" />
          </div>

          {/* Today's attendance donut */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Today's Breakdown</h2>
            <p className="text-xs text-slate-400 mb-4">All sections combined</p>
            <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
              <DonutChart segments={attendanceSegments} centerLabel="TODAY" />
              <div className="flex flex-col gap-2 flex-1 min-w-0">
                {attendanceSegments.map((seg, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: seg.color }} />
                      <span className="text-xs text-slate-600 truncate">{seg.label}</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-700 flex-shrink-0">{seg.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Row 3: Table + Tasks ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">

          {/* Recent absentees table */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800">Recent Absentees</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[520px]">
                <thead>
                  <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Adm No.</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Student</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Class</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Date</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAbsentees.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 sm:px-5 py-8 text-center text-slate-400 text-xs">
                        No absentees found
                      </td>
                    </tr>
                  ) : (
                    recentAbsentees.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-4 sm:px-5 py-3 text-slate-400 font-mono text-xs">{row.id}</td>
                        <td className="px-4 sm:px-5 py-3 font-medium text-slate-800 whitespace-nowrap">{row.name}</td>
                        <td className="px-4 sm:px-5 py-3 text-slate-500">{row.class}</td>
                        <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">{row.date}</td>
                        <td className="px-4 sm:px-5 py-3">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${statusStyle[row.status] ?? 'bg-slate-100 text-slate-600'}`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pending tasks */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Pending Tasks</h2>
            <p className="text-xs text-slate-400 mb-4">Action items requiring attention</p>
            <div className="flex flex-col gap-3">
              {pendingTasks.map((task, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer gap-3">
                  <span className="text-sm text-slate-700 font-medium leading-snug">{task.text}</span>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${task.color}`}>{task.count}</span>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-3">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
  {[
    canAdd  && { label: 'Mark Attendance', bg: 'bg-teal-600 text-white'      },
    canEdit && { label: 'Leave Request',   bg: 'bg-slate-100 text-slate-700' },
    canPost && { label: 'SMS Absentees',   bg: 'bg-slate-100 text-slate-700' },
    canView && { label: 'Reports',         bg: 'bg-slate-100 text-slate-700' },
  ]
    .filter(Boolean)
    .map((btn, i) => (
      <button key={i} className={`${btn.bg} text-xs font-semibold py-2 px-3 rounded-xl hover:opacity-90 transition-opacity text-center`}>
        {btn.label}
      </button>
    ))}
</div>
            </div>
          </div>

        </div>
      </div>
   ) : <NoAccess message={message.view} />}
    </div>
  )
}

export default AttendanceDashboard