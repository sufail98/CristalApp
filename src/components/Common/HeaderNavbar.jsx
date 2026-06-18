import React, { useState, useEffect, useRef } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import UserIcon from './UserIcon'
import { useTranslation } from 'react-i18next'

const HeaderNavbar = ({
  menus = [],
  pageTitle = '',
  showBack = true,
  appIcon = null,
}) => {
  const [activeDropdown, setActiveDropdown] = useState(null)
  const [hoveredMenu, setHoveredMenu]       = useState(null)
  const [hoveredTitle, setHoveredTitle]     = useState(false)
  const [mobileOpen, setMobileOpen]         = useState(false)
  const [expandedMobile, setExpandedMobile] = useState({})
  const [expandedGroup, setExpandedGroup]   = useState({})
  const [isMobile, setIsMobile]             = useState(false)   // ← JS-based
  const closeTimeoutRef = useRef()

  const navbarRef = useRef(null)
  const { t }     = useTranslation()
  const navigate  = useNavigate()

  const handleTitleClick = () => navigate('/')

  // ── Detect mobile via JS (avoids Tailwind JIT issues) ─────
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // ── Close desktop dropdowns on outside click ──────────────
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navbarRef.current && !navbarRef.current.contains(e.target)) {
        setActiveDropdown(null)
        setHoveredMenu(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ── Lock body scroll when sidebar is open ─────────────────
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  const hasGroups   = (menu) => menu?.submenuGroups?.length > 0
  const hasSubmenus = (menu) => menu?.submenus?.length > 0
  const hasChildren = (menu) => hasSubmenus(menu) || hasGroups(menu)

  const toggleMobileMenu  = (key) =>
    setExpandedMobile(prev => ({ ...prev, [key]: !prev[key] }))

  const toggleMobileGroup = (menuKey, groupKey) => {
    const k = `${menuKey}_${groupKey}`
    setExpandedGroup(prev => ({ ...prev, [k]: !prev[k] }))
  }

  const goTo = (route) => {
    navigate(route)
    setMobileOpen(false)
  }

  // ── Desktop: Flat dropdown panel ──────────────────────────
  const FlatPanel = ({ items, onClose }) => (
    <div className="bg-white border border-gray-200 rounded-lg shadow-xl py-1 min-w-[180px]">
      {items.map(item => (
        <button
          key={item.key}
          onClick={() => { navigate(item.route); onClose() }}
          className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-primary hover:text-blue-600 transition-colors"
        >
          {t(item.labelKey)}
        </button>
      ))}
    </div>
  )

  // ── Desktop: 2-panel grouped dropdown ─────────────────────
  const TwoPanelGrouped = ({ menu, onClose }) => {
    const [activeGroup, setActiveGroup] = useState(null)
    const activeItems = menu.submenuGroups.find(g => g.groupKey === activeGroup)?.items ?? []

    return (
      <div className="relative flex">
        <div className="bg-white border border-gray-200 rounded-lg shadow-md py-2 w-[170px] self-start">
          {menu.submenuGroups.map(group => (
            <button
              key={group.groupKey}
              onMouseEnter={() => setActiveGroup(group.groupKey)}
              onClick={() => setActiveGroup(group.groupKey)}
              className={`w-full flex items-center justify-between text-left px-4 py-2.5 text-sm font-medium transition-colors
                ${activeGroup === group.groupKey
                  ? 'text-white bg-primary border-r-2 border-blue-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-blue-600'
                }`}
            >
              {t(group.groupLabelKey, group.groupKey)}
              <svg className="w-3.5 h-3.5 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ))}
        </div>
        {activeItems.length > 0 && (
          <div className="absolute left-[172px] top-0 bg-white border border-gray-200 rounded-lg shadow-md py-2 min-w-[180px] z-10">
            {activeItems.map(item => (
              <button
                key={item.key}
                onClick={() => { navigate(item.route); onClose() }}
                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-primary hover:text-blue-600 transition-colors"
              >
                {t(item.labelKey)}
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }

  // ── Mobile sidebar ─────────────────────────────────────────
  const MobileSidebar = () => (
    <>
      {/* Backdrop */}
      <div
        style={{ opacity: mobileOpen ? 1 : 0, pointerEvents: mobileOpen ? 'auto' : 'none' }}
        className="fixed inset-0 bg-black/40 z-40 transition-opacity duration-300"
        onClick={() => setMobileOpen(false)}
      />

      {/* Drawer */}
      <div
        style={{ transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)' }}
        className="fixed top-0 left-0 h-full w-72 bg-white shadow-2xl z-50 transition-transform duration-300 ease-in-out flex flex-col"
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2">
            {appIcon && (
              <span className="w-6 h-6 flex items-center justify-center">
                {typeof appIcon === 'function'
                  ? React.createElement(appIcon)
                  : <span className="text-lg">{appIcon}</span>}
              </span>
            )}
            <span className="font-bold text-base text-gray-800">{pageTitle}</span>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-md text-gray-500 hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Menu list */}
        <nav className="flex-1 overflow-y-auto py-2">
          {menus.map(menu => {
            const isExpanded = !!expandedMobile[menu.key]
            return (
              <div key={menu.key}>
                {!hasChildren(menu) ? (
                  <button
                    onClick={() => goTo(menu.route)}
                    className="w-full flex items-center px-5 py-3 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                  >
                    {t(menu.labelKey)}
                  </button>
                ) : (
                  <button
                    onClick={() => toggleMobileMenu(menu.key)}
                    className={`w-full flex items-center justify-between px-5 py-3 text-sm font-medium transition-colors
                      ${isExpanded ? 'text-blue-600 bg-blue-50' : 'text-gray-700 hover:bg-gray-50'}`}
                  >
                    <span>{t(menu.labelKey)}</span>
                    <svg
                      style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                      className="w-4 h-4"
                      fill="none" stroke="currentColor" viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                )}

                {/* Flat submenus */}
                {isExpanded && hasSubmenus(menu) && !hasGroups(menu) && (
                  <div className="bg-gray-50 border-l-2 border-blue-200 ml-5">
                    {menu.submenus.map(item => (
                      <button
                        key={item.key}
                        onClick={() => goTo(item.route)}
                        className="w-full text-left px-5 py-2.5 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                      >
                        {t(item.labelKey)}
                      </button>
                    ))}
                  </div>
                )}

                {/* Grouped submenus */}
                {isExpanded && hasGroups(menu) && (
                  <div className="bg-gray-50 border-l-2 border-blue-200 ml-5">
                    {menu.submenuGroups.map(group => {
                      const gKey  = `${menu.key}_${group.groupKey}`
                      const gOpen = !!expandedGroup[gKey]
                      return (
                        <div key={group.groupKey}>
                          <button
                            onClick={() => toggleMobileGroup(menu.key, group.groupKey)}
                            className={`w-full flex items-center justify-between px-5 py-2.5 text-xs font-semibold uppercase tracking-wide transition-colors
                              ${gOpen ? 'text-blue-600' : 'text-gray-500 hover:text-blue-500'}`}
                          >
                            <span>{t(group.groupLabelKey, group.groupKey)}</span>
                            <svg
                              style={{ transform: gOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
                              className="w-3.5 h-3.5"
                              fill="none" stroke="currentColor" viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {gOpen && (
                            <div className="ml-3 border-l border-gray-200">
                              {group.items.map(item => (
                                <button
                                  key={item.key}
                                  onClick={() => goTo(item.route)}
                                  className="w-full text-left px-5 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                                >
                                  {t(item.labelKey)}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile sidebar — only mounted when isMobile is true */}
      {isMobile && <MobileSidebar />}

      <div
        ref={navbarRef}
        className="px-4 py-2 flex justify-between items-center text-black bg-white"
      >
        {/* ── LEFT ──────────────────────────────────────────── */}
        <div className="flex items-center gap-2">

          {/* Hamburger — only rendered on mobile via JS */}
          {isMobile && (
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="p-1.5 -ml-1 rounded-md text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          )}

          {/* TITLE — unchanged from original */}
          <div
            className="flex items-center gap-2 cursor-pointer group"
            onMouseEnter={() => setHoveredTitle(true)}
            onMouseLeave={() => setHoveredTitle(false)}
            onClick={handleTitleClick}
          >
            {showBack && (
              <div className="relative w-7 h-7 flex items-center justify-center flex-shrink-0">
                <span
                  className={`absolute inset-0 transition-all duration-300 flex items-center justify-center overflow-hidden
                    ${hoveredTitle ? 'opacity-0 scale-75' : 'opacity-100 scale-100'}`}
                >
                  {typeof appIcon === 'function'
                    ? <span className="w-7 h-7 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full">
                        {React.createElement(appIcon)}
                      </span>
                    : <span className="text-xl">{appIcon}</span>
                  }
                </span>
                <svg
                  className={`absolute w-5 h-5 text-blue-600 transition-all duration-300
                    ${hoveredTitle ? 'opacity-100 scale-100' : 'opacity-0 scale-75 translate-x-1'}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </div>
            )}
            <span className="font-bold text-xl group-hover:text-blue-600 transition-colors">
              {pageTitle}
            </span>
          </div>

          {/* Desktop nav — only rendered when NOT mobile */}
          {!isMobile && (
            <nav>
              <ul className="flex items-center space-x-2">
                {menus.map(menu => {
                  const menuHasChildren = hasChildren(menu)
                  const isOpen = hoveredMenu === menu.key

                  return (
                    <li
                      key={menu.key}
                      className="relative"
                      onMouseEnter={() => menuHasChildren && setHoveredMenu(menu.key)}
                      onMouseLeave={() => setHoveredMenu(null)}
                    >
                      {menuHasChildren ? (
                        <button
                          type="button"
                          className={`flex items-center gap-1 px-1 py-2 text-sm font-medium transition
                            ${isOpen ? 'text-blue-600' : 'text-gray-700 hover:text-blue-600'}`}
                        >
                          {t(menu.labelKey)}
                          <svg
                            className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                            fill="none" stroke="currentColor" viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                      ) : (
                        <NavLink
                          to={menu.route}
                          className={({ isActive }) =>
                            `flex items-center gap-1 px-1 py-2 text-sm font-medium transition
                            ${isActive ? 'text-blue-600' : 'text-gray-700 hover:text-blue-600'}`
                          }
                        >
                          {t(menu.labelKey)}
                        </NavLink>
                      )}

                      {isOpen && menuHasChildren && (
                        <div
  className="absolute left-0 top-full w-max z-50"
  onMouseEnter={() => clearTimeout(closeTimeoutRef.current)}
  onMouseLeave={() => {
    closeTimeoutRef.current = setTimeout(() => {
      setHoveredMenu(null);
    }, 1000);
  }}
>
                          <div className="h-2 w-full" />
                          {hasGroups(menu)
                            ? <TwoPanelGrouped menu={menu} onClose={() => setHoveredMenu(null)} />
                            : <FlatPanel items={menu.submenus} onClose={() => setHoveredMenu(null)} />
                          }
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </nav>
          )}
        </div>

        {/* ── RIGHT — unchanged ─────────────────────────────── */}
        <div className="flex items-center gap-4 relative">
          <UserIcon />
        </div>
      </div>
    </>
  )
}

export default HeaderNavbar