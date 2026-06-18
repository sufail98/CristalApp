import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import Navbar from '../../Common/Navbar'
import { apps } from '../../../utils/menuData'
import FrontOfficeDashboard from '../FrontOffice/FrontOfficeDashboard'
import StudentsDashboard from '../Students/StudentsDashboard'
import AdmissionDashboard from '../Admission/AdmissionDashboard'
import FeesDashboard from '../Fees/FeesDashboard'
import AccountsDashboard from '../Accounts/AccountDashboard'
import ExamDashboard from '../Exam/ExamDashboard'
import AttendanceDashboard from '../Attendance/AttendanceDashboard'
import NoticeBoardDashboard from '../NoticeBoard/NoticeBoardDashboard'
import {
  FaChartBar,
  FaChartPie,
  FaUserGraduate,
  FaMoneyBillWave,
  FaClipboardList,
  FaChevronLeft,
  FaChevronRight,
  FaExternalLinkAlt,
  FaExpand,
  FaCompress,
} from 'react-icons/fa'

const DASHBOARDS = [
    { id: 1, name: 'Front Office', slug: 'front-office', icon: <FaMoneyBillWave />, component: <FrontOfficeDashboard isEmbedded />, color: 'text-green-600 bg-green-50' },
  { id: 2, name: 'Students',     slug: 'students',     icon: <FaUserGraduate />,  component: <StudentsDashboard isEmbedded />,    color: 'text-blue-600 bg-blue-50' },
  { id: 3, name: 'Admission',    slug: 'admission',    icon: <FaClipboardList />, component: <AdmissionDashboard isEmbedded />,   color: 'text-purple-600 bg-purple-50' },
  { id: 4, name: 'Fees',         slug: 'fees',         icon: <FaChartBar />,      component: <FeesDashboard isEmbedded />,        color: 'text-orange-600 bg-orange-50' },
  { id: 5, name: 'Accounts',     slug: 'accounts',     icon: <FaChartPie />,      component: <AccountsDashboard isEmbedded />,    color: 'text-red-600 bg-red-50' },
  { id: 6, name: 'Exams',        slug: 'exams',        icon: <FaChartPie />,      component: <ExamDashboard isEmbedded />,        color: 'text-yellow-600 bg-yellow-50' },
  { id: 7, name: 'Attendance',   slug: 'attendance',   icon: <FaChartPie />,      component: <AttendanceDashboard isEmbedded />,  color: 'text-teal-600 bg-teal-50' },
  { id: 8, name: 'Notice Board', slug: 'notice-board', icon: <FaChartPie />,      component: <NoticeBoardDashboard isEmbedded />, color: 'text-gray-600 bg-gray-50' },
]

const SkeletonLoader = ({ dashboard }) => (
  <div className="absolute inset-0 bg-white flex flex-col gap-4 p-6 animate-pulse z-10">
    <div className="flex gap-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-24 flex-1 rounded-xl bg-gray-100" />
      ))}
    </div>
    <div className="flex gap-4 flex-1">
      <div className="flex-1 rounded-xl bg-gray-100" />
      <div className="w-72 rounded-xl bg-gray-100" />
    </div>
    <div className="h-48 rounded-xl bg-gray-100" />
  </div>
)

const EmptyPlaceholder = ({ dashboard }) => (
  <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-400">
    <div className={`text-4xl p-5 rounded-full ${dashboard.color}`}>
      {dashboard.icon}
    </div>
    <p className="text-base font-medium text-gray-500">{dashboard.name}</p>
    <p className="text-sm text-gray-400">No URL configured for this dashboard.</p>
    <p className="text-xs text-gray-300">
      Set the <code className="bg-gray-100 px-1 rounded text-gray-500">url</code> in the{' '}
      <code className="bg-gray-100 px-1 rounded text-gray-500">DASHBOARDS</code> array.
    </p>
  </div>
)

const Dashboard = () => {
  const location  = useLocation()
  const navigate  = useNavigate()
  const { slug }  = useParams()           // ← reads  /dashboard/:slug

  const feesApp = apps.find((app) => app.url === '/fees')
  const menus   = location.state?.menus || feesApp?.menus || []

  // Derive active dashboard from URL slug (fall back to first entry)
  const fromSlug      = DASHBOARDS.find((d) => d.slug === slug)
  const [activeDashboard, setActiveDashboard] = useState(fromSlug || DASHBOARDS[0])

  const [sidebarOpen, setSidebarOpen] = useState(true)
 const [iframeKeys,   setIframeKeys]   = useState({})
const [iframeLoaded, setIframeLoaded] = useState({})
const [fullscreen,   setFullscreen]   = useState(false)

  // Keep state in sync if the user navigates with browser back/forward
 useEffect(() => {
  const matched = DASHBOARDS.find((d) => d.slug === slug)
  if (matched) {
    setActiveDashboard(matched)
    if (!location.search.includes('embedded=true')) {
      navigate(`/dashboard/${matched.slug}?embedded=true`, { replace: true })
    }
  }
}, [slug])

  // On first load with no slug → redirect to default dashboard
  useEffect(() => {
    if (!slug) {
      navigate(`/dashboard/${DASHBOARDS[0].slug}?embedded=true`, { replace: true })
    }
  }, [])

  const handleSelect = (dashboard) => {
    setActiveDashboard(dashboard)
    // setIframeKey((k) => k + 1)
    navigate(`/dashboard/${dashboard.slug}?embedded=true`)   // ← updates the URL
  }

const handleRefresh = () => {
  setIframeKeys((prev) => ({ ...prev, [activeDashboard.id]: (prev[activeDashboard.id] || 0) + 1 }))
  setIframeLoaded((prev) => ({ ...prev, [activeDashboard.id]: false }))
}

  return (
    <div className="flex flex-col h-screen overflow-hidden">

      <Navbar
        menus={menus}
        pageTitle="Dashboard"
        subTitle={activeDashboard.name}
        actionButtons={[
          {
            label: fullscreen ? 'Exit Fullscreen' : 'Fullscreen',
            onClick: () => setFullscreen((f) => !f),
            icon: fullscreen ? <FaCompress size={13} /> : <FaExpand size={13} />,
          },
          ...(activeDashboard.url
            ? [{
                label: 'Open in New Tab',
                onClick: () => window.open(activeDashboard.url, '_blank'),
                icon: <FaExternalLinkAlt size={13} />,
              }]
            : []),
        ]}
      />

      <div className="flex flex-1 overflow-hidden">

        {!fullscreen && (
          <div
            className={`relative flex flex-col bg-white border-r border-gray-200 transition-all duration-200 shrink-0 ${
              sidebarOpen ? 'w-56' : 'w-14'
            }`}
          >
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              className="absolute -right-3 top-4 z-10 w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-600 hover:border-gray-300 shadow-sm transition"
              title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              {sidebarOpen ? <FaChevronLeft size={10} /> : <FaChevronRight size={10} />}
            </button>

            {sidebarOpen && (
              <div className="px-4 pt-4 pb-2">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400">
                  Dashboards
                </span>
              </div>
            )}

            <nav className="flex-1 overflow-y-auto py-2">
              {DASHBOARDS.map((db) => {
                const isActive = activeDashboard.id === db.id
                return (
                  <button
                    key={db.id}
                    onClick={() => handleSelect(db)}
                    title={!sidebarOpen ? db.name : ''}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors group
                      ${isActive
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                  >
                    <span
                      className={`text-sm shrink-0 rounded p-1.5 transition-colors ${
                        isActive ? db.color : 'bg-gray-100 text-gray-500 group-hover:bg-gray-200'
                      }`}
                    >
                      {db.icon}
                    </span>

                    {sidebarOpen && (
                      <span className="text-sm truncate">{db.name}</span>
                    )}

                    {isActive && sidebarOpen && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        )}

        <div className="flex-1 flex flex-col overflow-hidden bg-gray-50">
          <div className="flex-1 overflow-hidden relative">
 {DASHBOARDS.map((db) => (
  <div
    key={db.id}
    className="absolute inset-0 overflow-auto"
    style={{
      opacity: activeDashboard.id === db.id ? 1 : 0,
      pointerEvents: activeDashboard.id === db.id ? 'auto' : 'none',
    }}
  >
    {db.component ?? <EmptyPlaceholder dashboard={db} />}
  </div>
))}
/</div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard