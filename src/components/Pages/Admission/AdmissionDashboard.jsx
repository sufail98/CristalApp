// ─────────────────────────────────────────────────────────────
//  INSTALLATION
//  npm install recharts
//  or
//  yarn add recharts
// ─────────────────────────────────────────────────────────────

import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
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

// ── Loading Skeleton ──────────────────────────────────────
const SkeletonLoader = ({ type = 'bar' }) => {
  if (type === 'bar') {
    // Fixed heights to mimic a realistic bar chart shape
    const heights = [40, 55, 65, 75, 85, 95, 110, 120, 20, 30, 45, 60]
    return (
      <div className="flex flex-col gap-3">
        {/* Y-axis label stubs */}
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
        {/* X-axis label stubs */}
        <div className="flex gap-1 sm:gap-2 w-full">
          {heights.map((_, i) => (
            <div
              key={i}
              className="flex-1 h-2.5 bg-slate-200 rounded animate-pulse"
            />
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
  // Custom dark tooltip matching original design
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg text-xs shadow-lg">
          <div className="font-semibold">{label}</div>
          <div className="text-slate-200">{payload[0].value} admissions</div>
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

  // Custom center label — shows total count + "STUDENTS" text
  const CenterLabel = ({ viewBox }) => {
    const { cx, cy } = viewBox
    return (
      <>
        <text
          x={cx}
          y={cy - 6}
          textAnchor="middle"
          fontSize={18}
          fontWeight="700"
          fill="#1e293b"
        >
          {total}
        </text>
        <text
          x={cx}
          y={cy + 10}
          textAnchor="middle"
          fontSize={9}
          fill="#94a3b8"
        >
          STUDENTS
        </text>
      </>
    )
  }

  return (
    <PieChart width={128} height={128}>
      {/* Background track ring */}
      <Pie
        data={[{ value: 1 }]}
        cx={60}
        cy={60}
        innerRadius={44}
        outerRadius={60}
        startAngle={90}
        endAngle={-270}
        dataKey="value"
        strokeWidth={0}
        isAnimationActive={false}
      >
        <Cell fill="#f1f5f9" />
      </Pie>

      {/* Actual data ring */}
      <Pie
        data={segments.length > 0 && total > 0 ? segments : [{ value: 1, color: '#e2e8f0' }]}
        cx={60}
        cy={60}
        innerRadius={44}
        outerRadius={60}
        startAngle={90}
        endAngle={-270}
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

// ── Main Dashboard ─────────────────────────────────────────
// ── Main Dashboard ─────────────────────────────────────────
const AdmissionDashboard = () => {
  const [monthlyData, setMonthlyData] = useState([])
  const [recentAdmissions, setRecentAdmissions] = useState([])
  const [classSegments, setClassSegments] = useState([]) // Add state for classSegments
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true'
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/admission/dashboard')
  const { accYears } = useSelector((state) => state.accYear)
  const userId = useSelector((state) => state.auth.userData.id)
  const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]
  const navigate = useNavigate()
  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission("admissiondashboard")

  const [admissionSummary, setAdmissionSummary] = useState({
    total_students: 0,
    new_admissions: 0,
    pending_approvals: 0,
    bus_students: 0,
    nursery: 0,
    GRADE: 0,
  })
  const [loading, setLoading] = useState(false)

  // Color palette for different sections
  const colorPalette = [
    '#3b82f6', // blue
    '#10b981', // green
    '#f59e0b', // amber
    '#ef4444', // red
    '#8b5cf6', // purple
    '#ec4899', // pink
  ]

  // ── Fetch admission summary data ───────────────────────────
  useEffect(() => {
    const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]
    if (!activeYear) return

    setLoading(true)

axiosInstance.post(`admission-dashboard`, {
  accYear: activeYear.AccYear,
  userId,
})
      .then((res) => {
        console.log('API RESPONSE:', res.data)

        const student = res.data.studentData?.[0] || {}
        const totalStudents = student.TotalStudents || 0

        let classData = { nursery: 0, GRADE: 0 }

        // Process section-wise student data
        let sectionSegments = []
        if (res.data.sectionWiseStudent && Array.isArray(res.data.sectionWiseStudent)) {
          res.data.sectionWiseStudent.forEach((section, index) => {
            const standard = section.Standard?.trim().toUpperCase() || ''
            const count = section.TotalStudents || 0

            // Add to segments for donut chart
            sectionSegments.push({
              label: section.Standard?.trim() || `Standard ${index + 1}`,
              value: count,
              color: colorPalette[index % colorPalette.length],
            })

            // Calculate nursery vs grade for summary
            if (standard.includes('PREKG') || standard.includes('LKG') || standard.includes('UKG')) {
              classData.nursery += count
            } else {
              classData.GRADE += count
            }
          })
        }

        // Set class segments from actual data
        setClassSegments(sectionSegments.length > 0 ? sectionSegments : [
          { label: 'PRE KG / LKG / UKG', value: classData.nursery, color: '#3b82f6' },
          { label: 'GRADE', value: classData.GRADE, color: '#10b981' },
        ])

        setAdmissionSummary({
          total_students: totalStudents,
          new_admissions: student.TotalBoys || 0,
          pending_approvals: student.TotalGirls || 0,
          bus_students: student.TotalBusStudents || 0,
          nursery: classData.nursery,
          GRADE: classData.GRADE,
        })

        setMonthlyData(
          res.data.monthlyAdmissions?.map((m) => ({
            label: m.MonthName?.trim() || '',
            value: m.TotalAdmissions || 0,
          })) || []
        )

        const latestAdmissions = res.data.latestAdmissions || res.data.LatestAdmissions || []
        setRecentAdmissions(latestAdmissions.slice(0, 4))
      })
      .catch((err) => console.error('Failed to fetch admission dashboard:', err))
      .finally(() => setLoading(false))
  }, [accYears])

  const pendingTasks = [
    { text: 'TC verification pending', count: 0, color: 'bg-amber-100 text-amber-700' },
    { text: 'Fee collection incomplete', count: 0, color: 'bg-red-100 text-red-700' },
    { text: 'Photo upload missing', count: 0, color: 'bg-blue-100 text-blue-700' },
    { text: 'Birth cert. not submitted', count: 0, color: 'bg-purple-100 text-purple-700' },
  ]

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    )
  }

  return (
    <div className="overflow-x-hidden w-full bg-slate-50 min-h-screen">
      {!isEmbedded && <Navbar menus={menus} pageTitle={t('apps.admission')} appIcon={appData?.icon} />}

      {canView ? (
        <div className="w-full box-border p-2">

          {/* ── Stat Cards ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <StatCard
              icon="👨‍🎓" label="Total Admissions" value={admissionSummary.total_students}
              sub="All classes" bgColor="bg-blue-600" iconBg="bg-blue-500"
              textColor="text-white" delay={0}
            />
            <StatCard
              icon="👦" label="Total Boys" value={admissionSummary.new_admissions}
              sub="This year" bgColor="bg-emerald-500" iconBg="bg-emerald-400"
              textColor="text-white" delay={100}
            />
            <StatCard
              icon="👧" label="Total Girls" value={admissionSummary.pending_approvals}
              sub="This year" bgColor="bg-pink-500" iconBg="bg-pink-400"
              textColor="text-white" delay={200}
            />
            <StatCard
              icon="🚌" label="Bus Students" value={admissionSummary.bus_students}
              sub="Registered routes" bgColor="bg-violet-500" iconBg="bg-violet-400"
              textColor="text-white" delay={300}
            />
          </div>

          {/* ── Row 2: Charts ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

            {/* Monthly admissions — Recharts BarChart */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
              <div className="flex items-center justify-between mb-4 gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-slate-800">
                    Monthly Admissions
                  </h2>
                  <p className="text-xs text-slate-400">
                    {activeYear?.AccYear || '—'}
                  </p>
                </div>
              </div>
              {loading
                ? <SkeletonLoader type="bar" />
                : <BarChartComponent data={monthlyData} />
              }
            </div>

            {/* Class distribution — Recharts PieChart (donut) */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">
                Class Distribution
              </h2>
              <p className="text-xs text-slate-400 mb-4">
                {classSegments.length > 2 ? 'All standards' : 'Nursery vs Grades'}
              </p>

              {loading ? (
                <SkeletonLoader type="donut" />
              ) : (
                <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                  <DonutChartComponent segments={classSegments} />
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

          {/* ── Row 3: Recent Admissions Table ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">

            {/* Recent admissions table */}
            <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
              <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">
                  Recent Admissions
                </h2>
                <button className="text-xs text-blue-600 font-medium hover:underline flex-shrink-0" onClick={() => navigate('/admission/student-admission')}>
                  View all →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[480px]">
                  <thead>
                    <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Adm No.</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Student Name</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Gender</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Class</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Date of Joining</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAdmissions && recentAdmissions.length > 0 ? (
                      recentAdmissions.map((row, i) => (
                        <tr
                          key={i}
                          className="border-t border-slate-50 hover:bg-slate-50 transition-colors"
                        >
                          <td className="px-4 sm:px-5 py-3 text-slate-400 font-mono text-xs">
                            {row.Admno || row.id}
                          </td>
                          <td className="px-4 sm:px-5 py-3 font-medium text-slate-800 whitespace-nowrap">
                            {row.Name || row.name}
                          </td>
                          <td className="px-4 sm:px-5 py-3 text-slate-500">
                            <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium ${row.Gender === 'Girl'
                                ? 'bg-pink-100 text-pink-700'
                                : 'bg-blue-100 text-blue-700'
                              }`}>
                              {row.Gender === 'Girl' ? '👧' : '👦'} {row.Gender || '—'}
                            </span>
                          </td>
                          <td className="px-4 sm:px-5 py-3 text-slate-600 text-xs font-medium">
                            {row.Standard || '—'}
                          </td>
                          <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                            {row.DOJ ? new Date(row.DOJ).toLocaleDateString() : '—'}
                          </td>
                          <td className="px-4 sm:px-5 py-3">
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full capitalize bg-emerald-100 text-emerald-700">
                              Admitted
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-4 sm:px-5 py-3 text-center text-slate-400 text-xs"
                        >
                          No recent admissions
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


export default AdmissionDashboard