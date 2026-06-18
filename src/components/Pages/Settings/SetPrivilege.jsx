import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { SaveAll, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import CircularProgress from '@mui/material/CircularProgress'
import Checkbox from '@mui/material/Checkbox'
import Navbar from '../../Common/Navbar'             
import axiosInstance from '../../../utils/axiosConfig'
import { showToast } from '../../../utils/toast'
import { apps } from '../../../utils/menuData'

// ── Permission config ──────────────────────────────────────────────────────────
const PERMISSION_KEYS     = ['can_all', 'can_add', 'can_edit', 'can_delete', 'can_view', 'can_home']
const ALL_PERMISSION_KEYS = ['can_all', 'can_add', 'can_edit', 'can_delete', 'can_post', 'can_view', 'can_home']

const PERMISSION_LABELS = {
  can_all:    'All',
  can_add:    'Add',
  can_edit:   'Edit',
  can_delete: 'Delete',
  can_view:   'View',
  can_home:   'Home',
}

const defaultPrivilege = () =>
  ALL_PERMISSION_KEYS.reduce((acc, key) => ({ ...acc, [key]: false }), {})

// ── Build sections from apps structure ────────────────────────────────────────
function buildMenuSections(appList) {
  const sections = []

  for (const app of appList) {
    const items = []

    if (!app.menus || app.menus.length === 0) {
      items.push({ key: app.nameKey, labelKey: app.nameKey })
    } else {
      for (const menu of app.menus) {
        if (menu.submenuGroups?.length) {
          for (const group of menu.submenuGroups) {
            for (const item of group.items) {
              items.push({ key: item.key, labelKey: item.labelKey })
            }
          }
        } else if (menu.submenus?.length) {
          for (const sub of menu.submenus) {
            items.push({ key: sub.key, labelKey: sub.labelKey })
          }
        } else {
          items.push({ key: menu.key, labelKey: menu.labelKey })
        }
      }
    }

    if (items.length > 0) {
      sections.push({
        groupTitle: app.nameKey,
        icon:       app.icon,
        color:      app.color,
        items,
      })
    }
  }

  return sections
}

const menuSections  = buildMenuSections(apps)
const allWindowKeys = menuSections.flatMap((s) => s.items.map((i) => i.key))

// ── Get settings menus for Navbar (same pattern as UserGroup.jsx) ─────────────
const settingsApp   = apps.find((app) => app.nameKey === 'apps.settings')
const settingsMenus = settingsApp?.menus || []

// ── Component ─────────────────────────────────────────────────────────────────
const SetPrivilege = () => {
  const { userGroupId: usergroupId } = useParams()
  const { t } = useTranslation()

  const [activeGroupIndex, setActiveGroupIndex] = useState(0)
  const [saving,  setSaving]  = useState(false)
  const [loading, setLoading] = useState(false)

  const [privileges, setPrivileges] = useState(() => {
    const map = {}
    allWindowKeys.forEach((key) => { map[key] = defaultPrivilege() })
    return map
  })

  // ── Fetch existing privileges ──────────────────────────────────────────────
  useEffect(() => {
    const fetchPrivileges = async () => {
      if (!usergroupId) return
      try {
        setLoading(true)
        const res  = await axiosInstance.get(`get-privileges-byId/${usergroupId}`)
        const data = res.data

        if (Array.isArray(data) && data.length > 0) {
          setPrivileges((prev) => {
            const updated = { ...prev }
            data.forEach((item) => {
              if (updated[item.window_name] !== undefined) {
                updated[item.window_name] = {
                  can_all:    !!item.can_all,
                  can_add:    !!item.can_add,
                  can_edit:   !!item.can_edit,
                  can_delete: !!item.can_delete,
                  can_post:   !!item.can_post,
                  can_view:   !!item.can_view,
                  can_home:   !!item.can_home,
                }
              }
            })
            return updated
          })
        }
      } catch (err) {
        console.error('Fetch Privileges ERROR:', err?.response?.data || err)
        showToast.error('Failed to load privileges')
      } finally {
        setLoading(false)
      }
    }
    fetchPrivileges()
  }, [usergroupId])

  // ── Toggle single cell ─────────────────────────────────────────────────────
  const handleToggle = (windowKey, permKey) => {
    setPrivileges((prev) => {
      const current = { ...prev[windowKey] }

      if (permKey === 'can_all') {
        const newVal  = !current.can_all
        const updated = { ...current }
        PERMISSION_KEYS.forEach((k) => { updated[k] = newVal })
        return { ...prev, [windowKey]: updated }
      }

      const updated = { ...current, [permKey]: !current[permKey] }
      const others  = PERMISSION_KEYS.filter((k) => k !== 'can_all')
      updated.can_all = others.every((k) => updated[k])
      return { ...prev, [windowKey]: updated }
    })
  }

  // ── Toggle entire column for active group ─────────────────────────────────
  const handleColumnToggle = (permKey) => {
    const activeKeys = menuSections[activeGroupIndex].items.map((i) => i.key)
    const allChecked = activeKeys.every((k) => privileges[k][permKey])

    setPrivileges((prev) => {
      const next = { ...prev }
      activeKeys.forEach((windowKey) => {
        if (permKey === 'can_all') {
          const updated = { ...next[windowKey] }
          PERMISSION_KEYS.forEach((k) => { updated[k] = !allChecked })
          next[windowKey] = updated
        } else {
          const updated = { ...next[windowKey], [permKey]: !allChecked }
          const others  = PERMISSION_KEYS.filter((k) => k !== 'can_all')
          updated.can_all = others.every((k) => updated[k])
          next[windowKey] = updated
        }
      })
      return next
    })
  }

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const payload = {
      usergroup_id: usergroupId ? Number(usergroupId) : null,
      user_id:      null,
      privileges:   allWindowKeys.map((key) => ({
        window_name: key,
        ...privileges[key],
      })),
    }
    try {
      setSaving(true)
      console.log();
      
      await axiosInstance.post('/save-privileges', payload)
      showToast.success('Privileges saved successfully')
    //   window.location.reload()
    } catch (err) {
      console.error('Save Privileges ERROR:', err?.response?.data || err)
      showToast.error('Failed to save privileges')
    } finally {
      setSaving(false)
    }
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  const isColumnAllChecked = (permKey) =>
    menuSections[activeGroupIndex].items.every((item) => privileges[item.key][permKey])

  const getGroupCheckedCount = (sectionIndex) =>
    menuSections[sectionIndex].items.filter((item) => privileges[item.key]?.can_all).length

  const activeSection = menuSections[activeGroupIndex]

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Navbar — same pattern as UserGroup.jsx / FinancialYear.jsx ── */}
      <Navbar
        menus={settingsMenus}
        pageTitle={t('apps.settings')}
        subTitle={t('menus.settings.usergroup') + ' — Privileges'}
        actionButtons={[
          {
            label:    saving ? 'Saving...' : 'Save',
            icon:     saving
              ? <CircularProgress size={12} color="inherit" />
              : <SaveAll size={12} />,
            onClick:  handleSave,
            disabled: saving || loading,
          },
        ]}
      />

      {/* ── Loading ──────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex items-center justify-center h-[calc(100vh-140px)]">
          <div className="flex flex-col items-center gap-3">
            <svg className="w-8 h-8 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-sm text-gray-500">Loading privileges...</span>
          </div>
        </div>
      ) : (
        <div className="flex gap-0 p-3 h-[calc(100vh-140px)]">

          {/* ── Left sidebar ──────────────────────────────────────────── */}
          <div className="w-64 min-w-[220px] border border-gray-200 rounded-l-xl bg-white overflow-y-auto shadow-sm">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
              <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                Modules
              </h3>
            </div>

            <div className="divide-y divide-gray-100">
              {menuSections.map((section, idx) => {
                const isActive     = idx === activeGroupIndex
                const checkedCount = getGroupCheckedCount(idx)
                const totalCount   = section.items.length
                const Icon         = section.icon

                return (
                  <button
                    key={idx}
                    onClick={() => setActiveGroupIndex(idx)}
                    className={`
                      w-full text-left px-4 py-3 flex items-center justify-between
                      transition-all duration-200 cursor-pointer
                      ${isActive
                        ? 'bg-blue-50 border-l-4 border-blue-600 text-blue-700'
                        : 'border-l-4 border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`w-5 h-5 flex-shrink-0 flex items-center justify-center
                        ${isActive ? 'text-blue-600' : 'text-gray-400'}`}
                      >
                        {Icon && typeof Icon === 'function'
                          ? React.createElement(Icon)
                          : Icon}
                      </span>
                      <p className={`text-sm font-medium truncate ${isActive ? 'text-blue-700' : ''}`}>
                        {t(section.groupTitle)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`
                        text-[10px] px-1.5 py-0.5 rounded-full font-semibold
                        ${checkedCount === totalCount && totalCount > 0
                          ? 'bg-green-100 text-green-700'
                          : checkedCount > 0
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-gray-100 text-gray-400'
                        }
                      `}>
                        {checkedCount}/{totalCount}
                      </span>
                      <ChevronRight
                        size={14}
                        className={`transition-transform ${isActive ? 'text-blue-500 rotate-90' : 'text-gray-300'}`}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Right panel ───────────────────────────────────────────── */}
          <div className="flex-1 border border-l-0 border-gray-200 rounded-r-xl bg-white overflow-hidden flex flex-col shadow-sm">

            <div className="px-5 py-3 bg-gray-50 border-b border-gray-200">
              <h2 className="text-sm font-bold text-gray-800">
                {t(activeSection.groupTitle)}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {activeSection.items.length} menu{activeSection.items.length !== 1 ? 's' : ''}
              </p>
            </div>

         <div key={activeGroupIndex} className="flex-1 overflow-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-gray-100 text-gray-600">
                    <th className="text-left px-5 py-2.5 font-semibold border-b border-gray-200 w-56">
                      Window
                    </th>
                    {PERMISSION_KEYS.map((permKey) => (
                      <th
                        key={permKey}
                        className="text-center px-3 py-2.5 font-semibold border-b border-gray-200 whitespace-nowrap"
                      >
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="text-xs">{PERMISSION_LABELS[permKey]}</span>
                          <Checkbox
                            size="small"
                            checked={isColumnAllChecked(permKey)}
                            onChange={() => handleColumnToggle(permKey)}
                            sx={{ padding: '2px' }}
                            title={`Toggle All ${PERMISSION_LABELS[permKey]}`}
                          />
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {activeSection.items.map((item, iIdx) => {
                    const priv       = privileges[item.key]
                    const isEven     = iIdx % 2 === 0
                    const allGranted = priv?.can_all

                    return (
                      <tr
                        key={item.key}
                        className={`
                          ${isEven ? 'bg-white' : 'bg-gray-50/50'}
                          hover:bg-blue-50/40 transition-colors
                          ${allGranted ? 'bg-green-50/30' : ''}
                        `}
                      >
                        <td className="px-5 py-2 border-b border-gray-100">
                          <span className="text-gray-800 font-medium">
                            {t(item.labelKey)}
                          </span>
                        </td>

                        {PERMISSION_KEYS.map((permKey) => (
                          <td
                            key={permKey}
                            className="text-center border-b border-gray-100 py-1"
                          >
                            <Checkbox
                              size="small"
                              checked={!!priv?.[permKey]}
                              onChange={() => handleToggle(item.key, permKey)}
                              sx={{
                                padding: '3px',
                                '&.Mui-checked': {
                                  color: permKey === 'can_all' ? '#16a34a' : '#2563eb',
                                },
                              }}
                            />
                          </td>
                        ))}
                      </tr>
                    )
                  })}

                  {activeSection.items.length === 0 && (
                    <tr>
                      <td
                        colSpan={PERMISSION_KEYS.length + 1}
                        className="text-center py-12 text-gray-400"
                      >
                        No menus in this module
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default SetPrivilege