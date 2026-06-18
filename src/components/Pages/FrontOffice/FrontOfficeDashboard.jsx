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
import { useSelector } from 'react-redux'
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
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
    )
  }
}

// ── Bar Chart (Recharts) ───────────────────────────────────
const BarChartComponent = ({ data, tooltipSuffix = 'entries', color = '#6366f1' }) => {
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg text-xs shadow-lg">
          <div className="font-semibold">{label}</div>
          <div className="text-slate-200">{payload[0].value} {tooltipSuffix}</div>
        </div>
      )
    }
    return null
  }
  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} margin={{ top: 16, right: 4, left: -28, bottom: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {data.map((_, i) => (
            <Cell key={i} fill={color} opacity={0.7 + (i / Math.max(data.length, 1)) * 0.3} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Donut Chart (Recharts) ─────────────────────────────────
const DonutChartComponent = ({ segments, centerLabel = 'TOTAL' }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  const CenterLabel = ({ viewBox }) => {
    if (!viewBox) return null
    const { cx, cy } = viewBox
    return (
      <>
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize={18} fontWeight="700" fill="#1e293b">{total}</text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize={9} fill="#94a3b8">{centerLabel}</text>
      </>
    )
  }
  return (
    <PieChart width={128} height={128}>
      <Pie data={[{ value: 1 }]} cx={60} cy={60} innerRadius={44} outerRadius={60}
        startAngle={90} endAngle={-270} dataKey="value" strokeWidth={0} isAnimationActive={false}>
        <Cell fill="#f1f5f9" />
      </Pie>
      <Pie
        data={segments.length > 0 && total > 0 ? segments : [{ value: 1, color: '#e2e8f0' }]}
        cx={60} cy={60} innerRadius={44} outerRadius={60}
        startAngle={90} endAngle={-270} dataKey="value"
        strokeWidth={0} paddingAngle={segments.length > 1 ? 2 : 0}
      >
        {(segments.length > 0 && total > 0 ? segments : [{ value: 1, color: '#e2e8f0' }]).map((seg, i) => (
          <Cell key={i} fill={seg.color} />
        ))}
        <Label content={<CenterLabel />} position="center" />
      </Pie>
    </PieChart>
  )
}

// ── Mini Stat Row ──────────────────────────────────────────
const MiniStatRow = ({ icon, label, value, color }) => (
  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
    <div className="flex items-center gap-2 min-w-0">
      <span className="text-base flex-shrink-0">{icon}</span>
      <span className="text-xs text-slate-600 truncate font-medium">{label}</span>
    </div>
    <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${color}`}>{value}</span>
  </div>
)

// ── Main Dashboard ─────────────────────────────────────────
const FrontOfficeDashboard = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true'
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/frontoffice/dashboard')
  const { accYears } = useSelector((state) => state.accYear)
  const userId = useSelector((state) => state.auth.userData.id)
  const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]
  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission("frontofficedashboard")

  const [loading, setLoading] = useState(false)
  const [summary, setSummary] = useState({
    visitors_today: 0,
    complaints_open: 0,
    calls_today: 0,
    couriers_pending: 0,
    appointments_today: 0,
    enquiries_total: 0,
    enquiries_converted: 0,
    enquiries_pending: 0,
    enquiries_followup: 0,
  })
  const [monthlyVisitors, setMonthlyVisitors] = useState([])
  const [recentVisitors, setRecentVisitors]   = useState([])
  const [recentEnquiries, setRecentEnquiries] = useState([])

  // ── Fetch front-office summary ─────────────────────────────
  useEffect(() => {
    const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]
    if (!activeYear) return

    setLoading(true)
   axiosInstance.post(`front-office-dashboard`, {
  date: new Date().toISOString().split('T')[0],
  userId,
})
      .then((res) => {
        console.log("API RESPONSE:", res.data)
        const d = res.data || {}

        setSummary({
          visitors_today:      d.visitorstoday       || 0,
          complaints_open:     d.complaintstoday     || 0,
          calls_today:         d.callstoday          || 0,
          couriers_pending:    d.courierspending     || 0,
          appointments_today:  d.appointmentstoday   || 0,
          enquiries_total:     d.enquiry?.total      || 0,
          enquiries_converted: d.enquiry?.converted  || 0,
          enquiries_pending:   d.enquiry?.pending    || 0,
          enquiries_followup:  d.enquiry?.followup   || 0,
        })

        // FIX: monthly_visitors may come back as 0 (not an array) — guard safely
       setMonthlyVisitors(
  Array.isArray(d.monthly_visitors)
    ? d.monthly_visitors.map(m => ({
        label: m.MonthName || m.month || '',
        value: m.Count || m.count || 0,
      }))
    : d.monthly_visitors > 0
      ? [{ label: "Current", value: d.monthly_visitors }]
      : []
)

        setRecentVisitors((Array.isArray(d.recent_visitors) ? d.recent_visitors : []).slice(0, 5))
        setRecentEnquiries((Array.isArray(d.recentadmissionEnquiries) ? d.recentadmissionEnquiries : []).slice(0, 5))
      })
      .catch(err => console.error('Failed to fetch front-office dashboard:', err))
      .finally(() => setLoading(false))
  }, [accYears])

  // ── Chart segments ─────────────────────────────────────────
  const enquirySegments = [
    { label: 'Converted', value: summary.enquiries_converted, color: '#10b981' },
    { label: 'Pending',   value: summary.enquiries_pending,   color: '#f59e0b' },
    { label: 'Follow-up', value: summary.enquiries_followup,  color: '#6366f1' },
  ]

  const visitorBadge = {
    'checked-in':  'bg-emerald-100 text-emerald-700',
    'checked-out': 'bg-slate-100 text-slate-500',
    'pending':     'bg-amber-100 text-amber-700',
  }

  // FIX: keys lowercased; badge lookup uses .toLowerCase() to handle any casing from API
  const enquiryBadge = {
    'converted': 'bg-emerald-100 text-emerald-700',
    'pending':   'bg-amber-100 text-amber-700',
    'follow-up': 'bg-blue-100 text-blue-700',
    'cancelled': 'bg-red-100 text-red-700',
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
      {!isEmbedded && <Navbar menus={menus} pageTitle={t('apps.frontoffice')} appIcon={appData?.icon} />}

      {canView ? (
      <div className="w-full box-border p-2">

        {/* ── Row 1: Stat Cards (4 primary) ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
          <StatCard icon="🧑‍💼" label="Visitors Today"      value={summary.visitors_today}     sub="Logged in register"    bgColor="bg-indigo-600"  iconBg="bg-indigo-500"  textColor="text-white" delay={0}   />
          <StatCard icon="📞" label="Calls Today"           value={summary.calls_today}        sub="All call logs"         bgColor="bg-cyan-600"    iconBg="bg-cyan-500"    textColor="text-white" delay={100} />
          <StatCard icon="📦" label="Couriers Pending"      value={summary.couriers_pending}   sub="Awaiting delivery"     bgColor="bg-amber-500"   iconBg="bg-amber-400"   textColor="text-white" delay={200} />
          <StatCard icon="📅" label="Appointments Today"    value={summary.appointments_today} sub="Scheduled meetings"    bgColor="bg-violet-500"  iconBg="bg-violet-400"  textColor="text-white" delay={300} />
        </div>

        {/* ── Row 1b: Secondary stat cards (3) ── */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">
          <StatCard icon="⚠️"  label="Open Complaints"      value={summary.complaints_open}     sub="Needs resolution"     bgColor="bg-red-500"     iconBg="bg-red-400"     textColor="text-white" delay={400} />
          <StatCard icon="🎓" label="Total Enquiries"       value={summary.enquiries_total}     sub="Admission enquiries"  bgColor="bg-emerald-600" iconBg="bg-emerald-500" textColor="text-white" delay={500} />
          <StatCard icon="✅" label="Converted Enquiries"   value={summary.enquiries_converted} sub="Joined as students"   bgColor="bg-teal-600"    iconBg="bg-teal-500"    textColor="text-white" delay={600} />
        </div>

        {/* ── Row 2: Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

          {/* Monthly visitors bar chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">Monthly Visitor Log</h2>
                <p className="text-xs text-slate-400">{activeYear?.AccYear || '—'}</p>
              </div>
            </div>
            {loading ? (
              <SkeletonLoader type="bar" />
            ) : monthlyVisitors.length > 0 ? (
              <BarChartComponent 
  data={monthlyVisitors} 
  tooltipSuffix="visitors" 
  color="#6366f1" 
/>
            ) : (
              <div className="flex items-center justify-center h-40 text-slate-400 text-xs">
                No visitor data available
              </div>
            )}
          </div>

          {/* Enquiry status donut */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Enquiry Status</h2>
            <p className="text-xs text-slate-400 mb-4">Admission enquiry breakdown</p>
            {loading ? (
              <SkeletonLoader type="donut" />
            ) : (
              <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                <DonutChartComponent segments={enquirySegments} centerLabel="ENQUIRIES" />
                <div className="flex flex-col gap-2 flex-1 min-w-0">
                  {enquirySegments.map((seg, i) => (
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
            )}
          </div>
        </div>

        {/* ── Row 3: Module Activity Summary ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

          {/* Today's activity across all modules */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Today's Activity</h2>
            <p className="text-xs text-slate-400 mb-3">All modules — today</p>
            <div className="flex flex-col gap-2">
              <MiniStatRow icon="🧑‍💼" label="Visitor Register"   value={summary.visitors_today}     color="bg-indigo-100 text-indigo-700" />
              <MiniStatRow icon="📞" label="Call Log"             value={summary.calls_today}        color="bg-cyan-100 text-cyan-700"     />
              <MiniStatRow icon="📦" label="Courier Register"     value={summary.couriers_pending}   color="bg-amber-100 text-amber-700"   />
              <MiniStatRow icon="📅" label="Appointment Register" value={summary.appointments_today} color="bg-violet-100 text-violet-700" />
              <MiniStatRow icon="⚠️" label="Complaint Register"   value={summary.complaints_open}    color="bg-red-100 text-red-700"       />
              <MiniStatRow icon="🎓" label="Admission Enquiry"    value={summary.enquiries_total}    color="bg-emerald-100 text-emerald-700"/>
            </div>
          </div>

          {/* Recent visitors table */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800">Recent Visitors</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Name</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Purpose</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Whom to Meet</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">In-Time</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentVisitors.length > 0 ? (
                    recentVisitors.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        {/* FIX: support both snake_case and PascalCase visitor fields */}
                        <td className="px-4 sm:px-5 py-3 font-medium text-slate-800 whitespace-nowrap">
                          {row.visitorName || row.visitorName || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-500 text-xs">
                          {row.purpose || row.Purpose || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-500 text-xs whitespace-nowrap">
                          {row.
person_to_meet
 || row.WhomToMeet || row.whomToMeet || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                          {(row.in_time || row.InTime)
                            ? new Date(row.in_time || row.InTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                            : '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${visitorBadge[row.status?.toLowerCase()] || 'bg-emerald-100 text-emerald-700'}`}>
                            {row.status || 'checked-in'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-4 sm:px-5 py-6 text-center text-slate-400 text-xs">
                        No visitors today
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── Row 4: Enquiry Table ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">

          {/* Recent enquiries table */}
          <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800">Recent Admission Enquiries</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[520px]">
                <thead>
                  <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Applicant Name</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Class Sought</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Contact</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Date</th>
                    <th className="px-4 sm:px-5 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEnquiries.length > 0 ? (
                    recentEnquiries.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        {/* FIX: API returns snake_case — applicant_name, class_sought, enquiry_date */}
                        <td className="px-4 sm:px-5 py-3 font-medium text-slate-800 whitespace-nowrap">
                          {row.applicant_name || row.ApplicantName || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-500 text-xs">
                          {row.class_sought || row.ClassSought || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-400 font-mono text-xs">
                          {row.contact || row.Contact || '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                          {(row.enquiry_date || row.EnquiryDate)
                            ? new Date(row.enquiry_date || row.EnquiryDate).toLocaleDateString()
                            : '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3">
                          {/* FIX: normalise status to lowercase before badge lookup */}
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${enquiryBadge[row.status?.toLowerCase()] || 'bg-amber-100 text-amber-700'}`}>
                            {row.status || 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-4 sm:px-5 py-6 text-center text-slate-400 text-xs">
                        No recent enquiries
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      </div>
      ) : <NoAccess message={message.view} />}
    </div>
  )
}

export default FrontOfficeDashboard