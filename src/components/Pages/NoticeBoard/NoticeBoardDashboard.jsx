import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useSelector } from 'react-redux'
import Navbar from '../../Common/Navbar'
import apps from '../../../utils/menuData'
import axiosInstance from '../../../utils/axiosConfig'
import usePermission from '../../../hooks/usePermission'
import NoAccess from '../../Common/NoAccess'

// ── Mini Stat Card ─────────────────────────────────────────
const MiniStat = ({ icon, label, value, bgColor, iconBg, textColor }) => (
  <div className={`${bgColor} rounded-2xl p-4 sm:p-5 flex items-center gap-3 sm:gap-4 shadow-sm hover:shadow-md transition-shadow min-w-0`}>
    <div className={`${iconBg} w-11 h-11 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-xl sm:text-2xl flex-shrink-0`}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <div className={`text-xl sm:text-2xl font-bold ${textColor}`}>{value}</div>
      <div className={`text-xs sm:text-sm font-medium ${textColor} opacity-80 truncate`}>{label}</div>
    </div>
  </div>
)

// ── Skeleton Loaders ───────────────────────────────────────
const SkeletonBar = () => (
  <div className="flex flex-col gap-3">
    {[...Array(6)].map((_, i) => (
      <div key={i} className="flex items-center gap-3">
        <div className="w-16 h-3 bg-slate-200 rounded animate-pulse flex-shrink-0" />
        <div className="flex-1 h-2.5 bg-slate-200 rounded-full animate-pulse" />
        <div className="w-6 h-3 bg-slate-200 rounded animate-pulse flex-shrink-0" />
      </div>
    ))}
  </div>
)

const SkeletonRows = () => (
  <div className="flex flex-col gap-3 p-4">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="flex items-center gap-3">
        <div className="w-8 h-3 bg-slate-200 rounded animate-pulse" />
        <div className="flex-1 h-3 bg-slate-200 rounded animate-pulse" />
        <div className="w-16 h-3 bg-slate-200 rounded animate-pulse" />
        <div className="w-20 h-3 bg-slate-200 rounded animate-pulse" />
      </div>
    ))}
  </div>
)

// ── Standard-wise Feed Bar Chart ───────────────────────────
const StandardBar = ({ data }) => {
  const max = Math.max(...data.map(d => d.FeedCount), 1)
  const colors = ['#14b8a6', '#3b82f6', '#8b5cf6', '#f97316', '#ec4899', '#f59e0b', '#10b981', '#6366f1']
  return (
    <div className="flex flex-col gap-2 w-full">
      {data.map((d, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-slate-500 w-16 flex-shrink-0 font-medium">
            Std {d.StandardId}
          </span>
          <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div
              className="h-2.5 rounded-full transition-all duration-700"
              style={{
                width: `${(d.FeedCount / max) * 100}%`,
                background: colors[i % colors.length],
              }}
            />
          </div>
          <span className="text-xs font-semibold text-slate-600 w-6 text-right flex-shrink-0">
            {d.FeedCount}
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Feed Target Donut (SVG) ────────────────────────────────
const FeedTargetDonut = ({ segments }) => {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  let cumulative = 0
  const r = 52, cx = 64, cy = 64, strokeW = 16
  const circumference = 2 * Math.PI * r
  const renderSegments = total > 0 ? segments : [{ label: 'None', value: 1, color: '#e2e8f0' }]
  return (
    <svg width="128" height="128" viewBox="0 0 128 128" className="flex-shrink-0">
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f1f5f9" strokeWidth={strokeW} />
      {renderSegments.map((seg, i) => {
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
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#94a3b8">FEEDS</text>
    </svg>
  )
}

// ── Target Badge ───────────────────────────────────────────
const targetStyle = {
  All:      'bg-teal-100 text-teal-700',
  Teachers: 'bg-blue-100 text-blue-700',
  Students: 'bg-violet-100 text-violet-700',
  Parents:  'bg-pink-100 text-pink-700',
}

// ── Main Dashboard ─────────────────────────────────────────
const NoticeboardDashboard = () => {
  const location = useLocation()
  const { menus = [] } = location.state || {}
  const isEmbedded = new URLSearchParams(location.search).get('embedded') === 'true'
  const { t } = useTranslation()
  const appData = apps.find(a => a.url === '/noticeboard/dashboard')

  const { accYears } = useSelector((state) => state.accYear)
  const userId = useSelector((state) => state.auth.userData.id)
  const activeYear = accYears?.find(y => y.status === true) ?? accYears?.[0]

  const [filterTarget, setFilterTarget] = useState('All')
  const [loading, setLoading] = useState(false)

  // ── Dashboard state ────────────────────────────────────
  const [totalFeeds, setTotalFeeds] = useState(0)
  const [totalClassDiary, setTotalClassDiary] = useState(0)
  const [latestFeeds, setLatestFeeds] = useState([])
  const [standardWise, setStandardWise] = useState([])

  // ── Derived: target audience donut segments ────────────
  const [targetSegments, setTargetSegments] = useState([
    { label: 'All',      value: 0, color: '#14b8a6' },
    { label: 'Teachers', value: 0, color: '#3b82f6' },
    { label: 'Students', value: 0, color: '#8b5cf6' },
    { label: 'Parents',  value: 0, color: '#ec4899' },
  ])

  const { canView, message, loading: permLoading, fetched: permFetched } = usePermission("noticeboarddashboard")

  // ── Fetch API ──────────────────────────────────────────
  useEffect(() => {
    if (!activeYear) return

    setLoading(true)

    axiosInstance.post('notice-dashboard', {
      accYear: activeYear.AccYearId,
      userId,
    })
      .then((res) => {
        console.log('NOTICEBOARD API RESPONSE:', res.data)

        const data = res.data?.data || res.data || {}

        // ── Total Feeds ────────────────────────────────
        const feedCount = data.totalfeeds?.[0]?.TotalFeedCount || 0
        setTotalFeeds(feedCount)

        // ── Total Class Diary ──────────────────────────
        const diaryCount = data.totalclassdiarycount?.[0]?.TotalClassDiaryCount || 0
        setTotalClassDiary(diaryCount)

        // ── Latest Feeds ───────────────────────────────
        const feeds = data.latestfeeds || []
        setLatestFeeds(feeds)

        // ── Standard-wise feed count ───────────────────
        const stdWise = data.standardwisefeedcount || []
        setStandardWise(stdWise)

        // ── Derive target audience counts from latestfeeds
        if (feeds.length > 0) {
          const counts = { All: 0, Teachers: 0, Students: 0, Parents: 0 }
          feeds.forEach(f => {
            const target = f.feedTarget?.trim()
            if (target && counts[target] !== undefined) counts[target]++
            else if (target) counts.All++ // fallback
          })
          setTargetSegments([
            { label: 'All',      value: counts.All,      color: '#14b8a6' },
            { label: 'Teachers', value: counts.Teachers, color: '#3b82f6' },
            { label: 'Students', value: counts.Students, color: '#8b5cf6' },
            { label: 'Parents',  value: counts.Parents,  color: '#ec4899' },
          ])
        }
      })
      .catch((err) => console.error('Failed to fetch noticeboard dashboard:', err))
      .finally(() => setLoading(false))
  }, [accYears, userId])

  // ── Unique targets for filter tabs ────────────────────
  const targets = ['All', ...Array.from(new Set(latestFeeds.map(f => f.feedTarget?.trim()).filter(Boolean)))]

  const filteredFeeds = filterTarget === 'All'
    ? latestFeeds
    : latestFeeds.filter(f => f.feedTarget?.trim() === filterTarget)

  // ── Standard lookup helper ─────────────────────────────
  const getStdFeedCount = (stdId) =>
    standardWise.find(s => s.StandardId === stdId)?.FeedCount || 0

  if (!permFetched || permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="overflow-x-hidden w-full bg-slate-50 min-h-screen">
      {!isEmbedded && (
        <Navbar menus={menus} pageTitle={t('apps.noticeboard')} appIcon={appData?.icon} />
      )}

      {canView ? (
        <div className="w-full box-border p-2">

          {/* ── Stat Cards ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <MiniStat
              icon="📢"
              label="Total Feeds"
              value={totalFeeds}
              bgColor="bg-teal-600"
              iconBg="bg-teal-500"
              textColor="text-white"
            />
            <MiniStat
              icon="📓"
              label="Class Diary Entries"
              value={totalClassDiary}
              bgColor="bg-blue-600"
              iconBg="bg-blue-500"
              textColor="text-white"
            />
            <MiniStat
              icon="🏫"
              label="Standards Covered"
              value={standardWise.length}
              bgColor="bg-violet-500"
              iconBg="bg-violet-400"
              textColor="text-white"
            />
            <MiniStat
              icon="📋"
              label="Recent Feed Entries"
              value={latestFeeds.length}
              bgColor="bg-amber-500"
              iconBg="bg-amber-400"
              textColor="text-white"
            />
          </div>

          {/* ── Row 2: Charts ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 mb-6">

            {/* Standard-wise feed bar */}
            <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
              <div className="flex items-center justify-between mb-4 gap-2">
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-semibold text-slate-800">
                    Feeds by Standard
                  </h2>
                  <p className="text-xs text-slate-400">
                    Standard-wise feed count · {activeYear?.AccYear || activeYear?.AccYearId || '—'}
                  </p>
                </div>
                <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-medium flex-shrink-0">
                  {totalFeeds} Total
                </span>
              </div>
              {loading ? (
                <SkeletonBar />
              ) : standardWise.length > 0 ? (
                <StandardBar data={standardWise} />
              ) : (
                <p className="text-sm text-slate-400 text-center py-8">No standard data available.</p>
              )}
            </div>

            {/* Feed target donut */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-1">
                Feed Audience
              </h2>
              <p className="text-xs text-slate-400 mb-4">Target groups for feeds</p>
              {loading ? (
                <div className="flex items-center gap-4">
                  <div className="w-32 h-32 bg-slate-200 rounded-full animate-pulse flex-shrink-0" />
                  <div className="flex flex-col gap-3 flex-1">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-4 w-20 bg-slate-200 rounded animate-pulse" />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                  <FeedTargetDonut segments={targetSegments} />
                  <div className="flex flex-col gap-2 flex-1 min-w-0">
                    {targetSegments.map((seg, i) => (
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

          {/* ── Row 3: Latest Feeds Table ── */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden min-w-0 mb-6">
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-slate-100 gap-3 flex-wrap">
              <h2 className="text-sm sm:text-base font-semibold text-slate-800">Latest Feeds</h2>
              <div className="flex items-center gap-1.5 flex-wrap">
                {targets.map(target => (
                  <button
                    key={target}
                    onClick={() => setFilterTarget(target)}
                    className={`text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                      filterTarget === target
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {target}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <SkeletonRows />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[560px]">
                  <thead>
                    <tr className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Feed ID</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Feed Text</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Target</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Standards</th>
                      <th className="px-4 sm:px-5 py-3 text-left font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFeeds.length > 0 ? (
                      filteredFeeds.map((row, i) => {
                        const stdList = Array.isArray(row.StandardId)
                          ? [...new Set(row.StandardId.map(s => s.StandardId))].sort((a, b) => a - b)
                          : []
                        return (
                          <tr
                            key={i}
                            className="border-t border-slate-50 hover:bg-slate-50 transition-colors"
                          >
                            <td className="px-4 sm:px-5 py-3 text-slate-400 font-mono text-xs">
                              #{row.feedId || '—'}
                            </td>
                            <td className="px-4 sm:px-5 py-3 font-medium text-slate-800 max-w-[220px] truncate">
                              {row.feedText || '—'}
                            </td>
                            <td className="px-4 sm:px-5 py-3">
                              <span
                                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                                  targetStyle[row.feedTarget?.trim()] || 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {row.feedTarget?.trim() || '—'}
                              </span>
                            </td>
                            <td className="px-4 sm:px-5 py-3">
                              <div className="flex flex-wrap gap-1">
                                {stdList.length > 0 ? (
                                  stdList.map(s => (
                                    <span
                                      key={s}
                                      className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium"
                                    >
                                      Std {s}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-xs text-slate-400">—</span>
                                )}
                              </div>
                            </td>
                            <td className="px-4 sm:px-5 py-3 text-slate-400 text-xs whitespace-nowrap">
                              {row.CreatedDate
                                ? new Date(row.CreatedDate).toLocaleDateString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                  })
                                : '—'}
                            </td>
                          </tr>
                        )
                      })
                    ) : (
                      <tr>
                        <td colSpan="5" className="text-center py-10 text-slate-400 text-sm">
                          No feeds for this target.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      ) : (
        <NoAccess message={message.view} />
      )}
    </div>
  )
}

export default NoticeboardDashboard