// src/hooks/useMenuPermission.js
import { useEffect, useMemo } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { fetchPrivileges } from '../redux/slice/privilegeSlice'
import apps from '../utils/menuData'

const PERMISSION_KEYS = ['can_all', 'can_add', 'can_edit', 'can_delete', 'can_post', 'can_view', 'can_home']

const hasAnyPermission = (perm) =>
  perm ? PERMISSION_KEYS.some((k) => !!perm[k]) : false

const useMenuPermission = () => {
  const dispatch    = useDispatch()
  const userId      = useSelector((state) => state.auth.userData?.id)
  const userGroupId = useSelector((state) => state.auth.userData?.usergroupId)
  const { privileges, loading, fetched } = useSelector((s) => s.privilege)

  const isSuperAdmin = userId === 1

  useEffect(() => {
    if (isSuperAdmin) return
    if (userGroupId && !fetched && !loading) {
      dispatch(fetchPrivileges(userGroupId))
    }
  }, [userGroupId, fetched, loading, dispatch, isSuperAdmin])

  const filteredApps = useMemo(() => {
    if (isSuperAdmin) return apps
    if (!fetched || !privileges) return []

    return apps
      .map((app) => {
        // ── Apps with no menus (e.g. Dashboard, Timetable) ───────────────
        if (!app.menus || app.menus.length === 0) {
          return hasAnyPermission(privileges[app.nameKey]) ? app : null
        }

        // ── Check if ANY menu/submenu inside this app has any permission ──
        const appHasAnyPermission = app.menus.some((menu) => {
          // submenuGroups (e.g. Admission > Master)
          if (menu.submenuGroups) {
            return menu.submenuGroups.some((group) =>
              group.items.some((item) => hasAnyPermission(privileges[item.key]))
            )
          }
          // submenus
          if (menu.submenus && menu.submenus.length > 0) {
            return menu.submenus.some((sub) => hasAnyPermission(privileges[sub.key]))
          }
          // standalone menu
          return hasAnyPermission(privileges[menu.key])
        })

        if (!appHasAnyPermission) return null

        // ── Filter menus to only those the user has any permission on ─────
        const filteredMenus = app.menus
          .map((menu) => {
            if (menu.submenuGroups) {
              const filteredGroups = menu.submenuGroups
                .map((group) => {
                  const filteredItems = group.items.filter((item) =>
                    hasAnyPermission(privileges[item.key])
                  )
                  return filteredItems.length ? { ...group, items: filteredItems } : null
                })
                .filter(Boolean)
              return filteredGroups.length ? { ...menu, submenuGroups: filteredGroups } : null
            }

            if (menu.submenus && menu.submenus.length > 0) {
              const filteredSubs = menu.submenus.filter((sub) =>
                hasAnyPermission(privileges[sub.key])
              )
              return filteredSubs.length ? { ...menu, submenus: filteredSubs } : null
            }

            return hasAnyPermission(privileges[menu.key]) ? menu : null
          })
          .filter(Boolean)

        return { ...app, menus: filteredMenus }
      })
      .filter(Boolean)
  }, [privileges, fetched, isSuperAdmin])
// console.log(filteredApps);

  return {
    apps: filteredApps,
    isSuperAdmin,
    loading: isSuperAdmin ? false : loading,
    fetched: isSuperAdmin ? true  : fetched,
  }
}

export default useMenuPermission