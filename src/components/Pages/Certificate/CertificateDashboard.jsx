import React, { useState, useEffect, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Navbar from '../../Common/Navbar'
import apps from '../../../utils/menuData'
import axiosInstance from '../../../utils/axiosConfig'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'
import { showToast } from '../../../utils/toast'

const BRANCH_FALLBACK = 1

// ── Animated counter (same as ExamDashboard) ──────────────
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

const BarChart = ({ data, color = 'bg-blue-500' }) => {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="flex items-end gap-1 sm:gap-2 h-36 w-full">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1 flex-1 min-w-0">
          <span className="text-xs text-slate-500 font-medium hidden sm:block">{d.value}</span>
          <div
            className={`w-full ${color} rounded-t-md transition-all duration-700 hover:opacity-90`}
            style={{ height: `${(d.value / max) * 100}px`, opacity: 0.7 + (i / Math.max(data.length, 1)) * 0.3 }}
          />
          <span className="text-xs text-slate-400 truncate w-full text-center" title={d.label}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  )
}

const DonutChart = ({ segments, centerLabel = 'STATUS' }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  let cumulative = 0
  const r = 52
  const cx = 64
  const cy = 64
  const strokeW = 16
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
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={strokeW}
            strokeDasharray={`${circumference * pct} ${circumference * (1 - pct)}`}
            transform={`rotate(${rotation} ${cx} ${cy})`}
          />
        )
      })}
      <text x={cx} y={cy - 5} textAnchor="middle" fontSize="18" fontWeight="700" fill="#1e293b">
        {total}
      </text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#94a3b8">
        {centerLabel}
      </text>
    </svg>
  )
}

const SkeletonRows = () => (
  <div className="flex flex-col gap-3 p-4">
    {[...Array(4)].map((_, i) => (
      <div key={i} className="h-10 bg-slate-100 rounded-xl animate-pulse" />
    ))}
  </div>
)

const statusStyle = {
  issued: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  other: 'bg-slate-100 text-slate-600',
}

const normalizeStatus = (raw) => {
  const s = (raw && String(raw).toLowerCase() !== 'undefined' ? String(raw) : '').toLowerCase()
  if (s === 'issued') return 'issued'
  if (!s || s === 'pending') return 'pending'
  return 'other'
}

const CertificateDashboard = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { menus: stateMenus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true'

  const appData = apps.find((a) => a.url === '/certificate/dashboard')
  const menus = stateMenus.length ? stateMenus : appData?.menus || []
  const studentsApp = apps.find((a) => a.url === 'students/dashboard')
  const studentMenus = studentsApp?.menus || []

  const selectedBranchId = useSelector((state) => state.auth?.userData?.branchId) || BRANCH_FALLBACK

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission('certificatedashboard')

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const res = await axiosInstance.get(`/student-certificate-record/branch/${selectedBranchId}`)
        let data = res?.data?.data ?? res?.data ?? []
        if (!Array.isArray(data)) data = []
        if (!cancelled) setRecords(data)
      } catch (err) {
        console.error('Certificate dashboard fetch error:', err)
        if (!cancelled) {
          setRecords([])
          showToast.error('Failed to load certificate data')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [selectedBranchId])

  const {
    totalMasters,
    issuedCount,
    pendingCount,
    totalDetailLines,
    barData,
    statusSegments,
    recentRows,
    pendingSideTasks,
  } = useMemo(() => {
    let masters = 0
    let issued = 0
    let pending = 0
    let other = 0
    let detailLines = 0
    const nameCounts = {}

    records.forEach((rec) => {
      const master = rec.master || rec
      masters += 1
      const st = normalizeStatus(master.status)
      if (st === 'issued') issued += 1
      else if (st === 'pending') pending += 1
      else other += 1

      const details = rec.details || rec.Details || []
      if (!details.length) {
        detailLines += 1
      } else {
        detailLines += details.length
        details.forEach((det) => {
          const n = (det.certificatename ?? det.CertificateName ?? '').trim() || 'Unnamed'
          nameCounts[n] = (nameCounts[n] || 0) + 1
        })
      }
    })

    const bar = Object.entries(nameCounts)
      .map(([label, value]) => ({ label: label.length > 14 ? `${label.slice(0, 12)}…` : label, value, fullLabel: label }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)

    const barDataResolved =
      bar.length > 0
        ? bar.map(({ label, value }) => ({ label, value }))
        : [{ label: '—', value: 0 }]

    const segments = [
      { label: 'Issued', value: issued, color: '#10b981' },
      { label: 'Pending', value: pending, color: '#f59e0b' },
      { label: 'Other', value: other, color: '#64748b' },
    ]

    const flatRecent = []
    records.forEach((rec) => {
      const master = rec.master || rec
      const details = rec.details || rec.Details || []
      const adm = master.admissionno ?? master.AdmissionNo ?? '—'
      const status = master.status
      const created = master.createddate ?? master.CreatedDate
      const id = master.certificaterecordid ?? master.Certificaterecordid

      if (!details.length) {
        flatRecent.push({ key: `${id}-0`, adm, certName: '—', status, created })
      } else {
        details.forEach((det, i) => {
          flatRecent.push({
            key: `${id}-${i}`,
            adm,
            certName: det.certificatename ?? det.CertificateName ?? '—',
            status,
            created,
          })
        })
      }
    })

    flatRecent.sort((a, b) => new Date(b.created || 0) - new Date(a.created || 0))
    const recent = flatRecent.slice(0, 12)

    let missingFile = 0
    let multiLine = 0
    records.forEach((rec) => {
      const details = rec.details || rec.Details || []
      if (details.length > 1) multiLine += 1
      details.forEach((det) => {
        const f = det.certificate ?? det.Certificate
        if (!f || String(f).trim() === '') missingFile += 1
      })
    })

    const awaiting = pending

    return {
      totalMasters: masters,
      issuedCount: issued,
      pendingCount: pending,
      totalDetailLines: detailLines,
      barData: barDataResolved,
      statusSegments: segments,
      recentRows: recent,
      pendingSideTasks: [
        { text: 'Awaiting issue / pending', count: awaiting, color: 'bg-amber-100 text-amber-700' },
        { text: 'Records with multiple certificates', count: multiLine, color: 'bg-blue-100 text-blue-700' },
        { text: 'Detail rows missing file name', count: missingFile, color: 'bg-red-100 text-red-700' },
        { text: 'Total certificate line items', count: detailLines, color: 'bg-slate-100 text-slate-700' },
      ],
    }
  }, [records])

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="overflow-x-hidden w-full bg-slate-50 min-h-screen">
      {!isEmbedded && <Navbar menus={menus} pageTitle={t('apps.certificate')} appIcon={appData?.icon} />}
      {canView ? (
        <div className="w-full box-border p-2">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <StatCard
              icon="📇"
              label="Student records"
              value={totalMasters}
              sub="Certificate master rows"
              bgColor="bg-blue-600"
              iconBg="bg-blue-500"
              textColor="text-white"
              delay={0}
            />
            <StatCard
              icon="✅"
              label="Issued"
              value={issuedCount}
              sub="Marked issued"
              bgColor="bg-emerald-500"
              iconBg="bg-emerald-400"
              textColor="text-white"
              delay={100}
            />
            <StatCard
              icon="⏳"
              label="Pending"
              value={pendingCount}
              sub="Not yet issued"
              bgColor="bg-amber-500"
              iconBg="bg-amber-400"
              textColor="text-white"
              delay={200}
            />
            <StatCard
              icon="📄"
              label="Line items"
              value={totalDetailLines}
              sub="Certificate entries"
              bgColor="bg-indigo-500"
              iconBg="bg-indigo-400"
              textColor="text-white"
              delay={300}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">
            <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
              <div className="flex items-center justify-between mb-4 gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-slate-800">Certificates by name</h2>
                  <p className="text-xs text-slate-400">Top types in this branch</p>
                </div>
              </div>
              {loading ? (
                <SkeletonRows />
              ) : (
                <BarChart data={barData} color="bg-blue-500" />
              )}
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Record status</h2>
              <p className="text-xs text-slate-400 mb-4">Master rows by status</p>
              <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                <DonutChart segments={statusSegments} centerLabel="RECORDS" />
                <div className="flex flex-col gap-2 flex-1 min-w-0">
                  {statusSegments.map((seg, i) => (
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

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
            <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm overflow-hidden min-w-0">
              <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100">
                <h2 className="text-sm sm:text-base font-semibold text-slate-800">Recent activity</h2>
              </div>
              <div className="overflow-x-auto">
                {loading ? (
                  <SkeletonRows />
                ) : (
                  <table className="w-full text-sm min-w-[520px]">
                    <thead>
                      <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                        <th className="px-4 sm:px-5 py-3 text-left font-medium">Adm No.</th>
                        <th className="px-4 sm:px-5 py-3 text-left font-medium">Certificate</th>
                        <th className="px-4 sm:px-5 py-3 text-left font-medium">Status</th>
                        <th className="px-4 sm:px-5 py-3 text-left font-medium">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 sm:px-5 py-8 text-center text-slate-400 text-xs">
                            No certificate records in this branch
                          </td>
                        </tr>
                      ) : (
                        recentRows.map((row) => {
                          const st = normalizeStatus(row.status)
                          return (
                            <tr key={row.key} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                              <td className="px-4 sm:px-5 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">{row.adm}</td>
                              <td className="px-4 sm:px-5 py-3 font-medium text-slate-800 max-w-[200px] truncate">{row.certName}</td>
                              <td className="px-4 sm:px-5 py-3">
                                <span
                                  className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                                    statusStyle[st] ?? statusStyle.other
                                  }`}
                                >
                                  {st === 'pending' && (!row.status || String(row.status).toLowerCase() === 'undefined')
                                    ? 'Pending'
                                    : row.status || 'Pending'}
                                </span>
                              </td>
                              <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                                {row.created ? new Date(row.created).toLocaleString() : '—'}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">Overview</h2>
              <p className="text-xs text-slate-400 mb-4">Derived from stored records</p>
              <div className="flex flex-col gap-3">
                {pendingSideTasks.map((task, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 gap-3"
                  >
                    <span className="text-sm text-slate-700 font-medium leading-snug">{task.text}</span>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0 ${task.color}`}>{task.count}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-3">Quick actions</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/students/student-certificate-record', { state: { menus: studentMenus } })
                    }
                    className="bg-blue-600 text-white text-xs font-semibold py-2 px-3 rounded-xl hover:opacity-90 transition-opacity text-center"
                  >
                    Student records
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/certificate/transfer', { state: { menus } })}
                    className="bg-slate-100 text-slate-700 text-xs font-semibold py-2 px-3 rounded-xl hover:bg-slate-200 transition-colors text-center"
                  >
                    Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/certificate/bonafide', { state: { menus } })}
                    className="bg-slate-100 text-slate-700 text-xs font-semibold py-2 px-3 rounded-xl hover:bg-slate-200 transition-colors text-center"
                  >
                    Bonafide
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/certificate/conduct', { state: { menus } })}
                    className="bg-slate-100 text-slate-700 text-xs font-semibold py-2 px-3 rounded-xl hover:bg-slate-200 transition-colors text-center"
                  >
                    Conduct
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <NoAccess message={message.view} />
      )}
    </div>
  )
}

export default CertificateDashboard
