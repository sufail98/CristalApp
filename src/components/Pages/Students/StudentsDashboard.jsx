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
const StatCard = ({ icon, label, value, sub, bgColor, iconBg, textColor, delay }) => {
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
    </div>
  )
}

// ── Loading Skeleton ──────────────────────────────────────
const SkeletonLoader = ({ type = 'bar' }) => {
  if (type === 'bar') {
    const heights = [40, 55, 65, 75, 85, 95, 110, 120, 20, 30]
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-1 sm:gap-2 h-36 w-full">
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

  if (type === 'rows') {
    return (
      <div className="flex flex-col gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />
        ))}
      </div>
    )
  }
}

// ── Bar Chart (Recharts) ───────────────────────────────────
const BarChartComponent = ({ data, tooltipSuffix = '' }) => {
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg text-xs shadow-lg">
          <div className="font-semibold">{label}</div>
          <div className="text-slate-200">{payload[0].value}{tooltipSuffix}</div>
        </div>
      )
    }
    return null
  }

  return (
    <ResponsiveContainer width="100%" height={144}>
      <BarChart data={data} margin={{ top: 16, right: 4, left: -28, bottom: 0 }}>
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={48}>
          {data.map((_, i) => (
            <Cell key={i} fill="#14b8a6" opacity={0.7 + (i / Math.max(data.length, 1)) * 0.3} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// ── Donut Chart (Recharts) — mirrors AdmissionDashboard ───
const DonutChartComponent = ({ segments, centerLabel = 'TOTAL' }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0)

  // cx/cy are hardcoded to match the fixed PieChart dimensions (cx=60, cy=60)
  // so we never depend on viewBox which can be undefined on first render
  const CenterLabel = () => (
    <>
      <text x={60} y={54} textAnchor="middle" fontSize={18} fontWeight="700" fill="#1e293b">
        {total}
      </text>
      <text x={60} y={70} textAnchor="middle" fontSize={9} fill="#94a3b8">
        {centerLabel}
      </text>
    </>
  )

  return (
    <PieChart width={128} height={128}>
      {/* Background track ring */}
      <Pie
        data={[{ value: 1 }]}
        cx={60} cy={60}
        innerRadius={44} outerRadius={60}
        startAngle={90} endAngle={-270}
        dataKey="value"
        strokeWidth={0}
        isAnimationActive={false}
      >
        <Cell fill="#f1f5f9" />
      </Pie>

      {/* Actual data ring */}
      <Pie
        data={segments.length > 0 && total > 0 ? segments : [{ value: 1, color: '#e2e8f0' }]}
        cx={60} cy={60}
        innerRadius={44} outerRadius={60}
        startAngle={90} endAngle={-270}
        dataKey="value"
        strokeWidth={0}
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

// ── Pill badge ─────────────────────────────────────────────
const Badge = ({ children, color }) => (
  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${color}`}>{children}</span>
)

// ── Color palette — same as AdmissionDashboard ─────────────
const colorPalette = [
  '#3b82f6', // blue
  '#10b981', // green
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // purple
  '#ec4899', // pink
]

// ── Main Dashboard ─────────────────────────────────────────
const StudentsDashboard = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true'
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/students/dashboard')
  const { accYears } = useSelector((state) => state.accYear)
  const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission("studentsdashboard")


  // ── State ──────────────────────────────────────────────────
  const [studentSummary, setStudentSummary] = useState({
    total_students: 0,
    total_boys: 0,
    total_girls: 0,
  })
  const [classDistribution, setClassDistribution]   = useState([])
  const [classSegments, setClassSegments]           = useState([]) // donut segments
  const [lateComingList, setLateComingList]         = useState([])
  const [earlyGoingList, setEarlyGoingList]         = useState([])
  const [recentCertificates, setRecentCertificates] = useState([])
  const [loading, setLoading]                       = useState(false)

  // ── Fetch ──────────────────────────────────────────────────
  useEffect(() => {
    const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]
    if (!activeYear) return

    setLoading(true)
    axiosInstance
      .post('current-student-summary', {
        accYear: activeYear.AccYear,
        date: new Date().toISOString().split('T')[0],
      })
      .then(res => {
        console.log('Student Summary:', res.data)
        if (!res.data.error) {
          // summary
          const summary = res.data?.summary?.[0]
          setStudentSummary({
            total_students: summary?.TotalStudents ?? 0,
            total_boys:     summary?.TotalBoys    ?? 0,
            total_girls:    summary?.TotalGirls   ?? 0,
          })

          // class distribution → bar chart + donut segments
          const dist = res.data?.Class_distribution ?? []
          const mapped = dist.map(d => ({ label: d.Standard, value: d.TotalStudents }))
          setClassDistribution(mapped)

          // build donut segments from class distribution (mirrors AdmissionDashboard)
          const segments = dist.map((d, index) => ({
            label: d.Standard,
            value: d.TotalStudents,
            color: colorPalette[index % colorPalette.length],
          }))
          setClassSegments(segments)

          // late coming & early going
          setLateComingList(res.data?.Late_coming   ?? [])
          setEarlyGoingList(res.data?.Early_going   ?? [])

          // recent certificate records
          setRecentCertificates(res.data?.Recent_certificate_records ?? [])
        }
      })
      .catch(err => console.error('Failed to fetch student summary:', err))
      .finally(() => setLoading(false))
  }, [accYears])

  // fallback bar data while no class distribution loaded
  const fallbackBarData = [
    { label: 'Jun', value: 0 }, { label: 'Jul', value: 0 },
    { label: 'Aug', value: 0 }, { label: 'Sep', value: 0 },
    { label: 'Oct', value: 0 }, { label: 'Nov', value: 0 },
    { label: 'Dec', value: 0 }, { label: 'Jan', value: 0 },
    { label: 'Feb', value: 0 }, { label: 'Mar', value: 0 },
  ]

 const barData = classDistribution.length > 0 ? classDistribution : fallbackBarData

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <div className="overflow-x-hidden w-full bg-slate-50 min-h-screen">
      {!isEmbedded && <Navbar menus={menus} pageTitle={t('apps.students')} appIcon={appData?.icon} />}
{canView ? (
      <div className="w-full box-border p-2">

        {/* ── Stat Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          <StatCard icon="👨‍🎓" label="Total Students"  value={studentSummary.total_students}
            sub="All classes"        bgColor="bg-teal-600"    iconBg="bg-teal-500"    textColor="text-white" delay={0} />
          <StatCard icon="👦"  label="Total Boys"       value={studentSummary.total_boys}
            sub="Male students"      bgColor="bg-blue-500"    iconBg="bg-blue-400"    textColor="text-white" delay={100} />
          <StatCard icon="👧"  label="Total Girls"      value={studentSummary.total_girls}
            sub="Female students"    bgColor="bg-pink-500"    iconBg="bg-pink-400"    textColor="text-white" delay={200} />
          <StatCard icon="✅"  label="Active Students"  value={studentSummary.total_students}
            sub="Currently enrolled" bgColor="bg-emerald-500" iconBg="bg-emerald-400" textColor="text-white" delay={300} />
        </div>

        {/* ── Row 2: Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

          {/* Students by Class — BarChart */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <div className="flex items-center justify-between mb-4 gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">
                  {classDistribution.length > 0 ? 'Students by Class' : 'Monthly Attendance (%)'}
                </h2>
                <p className="text-xs text-slate-400">{activeYear?.AccYear || '—'}</p>
              </div>
              {classDistribution.length > 0 && (
                <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium flex-shrink-0">
                  {classDistribution.length} classes
                </span>
              )}
            </div>
            {loading
              ? <SkeletonLoader type="bar" />
              : <BarChartComponent data={barData} tooltipSuffix={classDistribution.length > 0 ? ' students' : '% attendance'} />
            }
          </div>

          {/* ── Class Distribution Donut — mirrors AdmissionDashboard ── */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">
              Class Distribution
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              {classSegments.length > 0 ? 'All standards' : 'No data yet'}
            </p>

            {loading ? (
              <SkeletonLoader type="donut" />
            ) : (
              <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                <DonutChartComponent segments={classSegments} centerLabel="STUDENTS" />
                {/* Scrollable legend — same pattern as AdmissionDashboard */}
                <div className="flex flex-col gap-2 flex-1 min-w-0 max-h-48 overflow-y-auto">
                  {classSegments.map((seg, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ background: seg.color }}
                        />
                        <span className="text-xs text-slate-600 truncate">{seg.label}</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-700 flex-shrink-0">
                        {seg.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Row 3: Late Coming + Early Going ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 mb-6">

          {/* Late Coming */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">🕐 Late Coming</h2>
                <p className="text-xs text-slate-400">Students arriving late today</p>
              </div>
              <Badge color="bg-amber-100 text-amber-700">{lateComingList.length}</Badge>
            </div>
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-4"><SkeletonLoader type="rows" /></div>
              ) : lateComingList.length > 0 ? (
                <table className="w-full text-sm min-w-[400px]">
                  <thead>
                    <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                      <th className="px-4 py-3 text-left font-medium">Adm No.</th>
                      <th className="px-4 py-3 text-left font-medium">Time</th>
                      <th className="px-4 py-3 text-left font-medium">Reason</th>
                      <th className="px-4 py-3 text-left font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lateComingList.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">{row.admno ?? '—'}</td>
                        <td className="px-4 py-3 text-amber-600 font-semibold text-xs whitespace-nowrap">{row.permissiontime ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs capitalize">{row.reason ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{row.permissiondate ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="px-4 py-6 text-center text-slate-400 text-xs">No late arrivals today</p>
              )}
            </div>
          </div>

          {/* Early Going */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">🚪 Early Going</h2>
                <p className="text-xs text-slate-400">Students leaving early today</p>
              </div>
              <Badge color="bg-red-100 text-red-700">{earlyGoingList.length}</Badge>
            </div>
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-4"><SkeletonLoader type="rows" /></div>
              ) : earlyGoingList.length > 0 ? (
                <table className="w-full text-sm min-w-[400px]">
                  <thead>
                    <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                      <th className="px-4 py-3 text-left font-medium">Adm No.</th>
                      <th className="px-4 py-3 text-left font-medium">Time</th>
                      <th className="px-4 py-3 text-left font-medium">Reason</th>
                      <th className="px-4 py-3 text-left font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {earlyGoingList.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">{row.admno ?? '—'}</td>
                        <td className="px-4 py-3 text-red-500 font-semibold text-xs whitespace-nowrap">{row.permissiontime ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-500 text-xs capitalize">{row.reason ?? '—'}</td>
                        <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{row.permissiondate ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="px-4 py-6 text-center text-slate-400 text-xs">No early departures today</p>
              )}
            </div>
          </div>
        </div>

        {/* ── Row 4: Recent Certificate Records ── */}
        <div className="grid grid-cols-1 gap-3 sm:gap-4 mb-6">
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">📄 Recent Certificate Records</h2>
                <p className="text-xs text-slate-400">Latest issued certificates</p>
              </div>
              <Badge color="bg-blue-100 text-blue-700">{recentCertificates.length}</Badge>
            </div>
            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-4"><SkeletonLoader type="rows" /></div>
              ) : recentCertificates.length > 0 ? (
                <table className="w-full text-sm min-w-[480px]">
                  <thead>
                    <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Adm No.</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Status</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Created Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentCertificates.map((row, i) => (
                      <tr key={i} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                        <td className="px-4 sm:px-5 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {row.admissionno ?? '—'}
                        </td>
                        <td className="px-4 sm:px-5 py-3">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                            !row.status || row.status === 'undefined'
                              ? 'bg-slate-100 text-slate-500'
                              : row.status === 'issued'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {!row.status || row.status === 'undefined' ? 'Pending' : row.status}
                          </span>
                        </td>
                        <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                          {row.createddate ? new Date(row.createddate).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="px-4 py-6 text-center text-slate-400 text-xs">No certificate records found</p>
              )}
            </div>
          </div>
        </div>

      </div>
      ) : <NoAccess message={message.view} />}
    </div>
  )
}

export default StudentsDashboard