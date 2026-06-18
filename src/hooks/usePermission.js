// hooks/usePermission.js
import { useEffect, useMemo } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { fetchPrivileges } from '../redux/slice/privilegeSlice'

const DEFAULT_PERMISSION = {
  can_all: false,
  can_add: false,
  can_edit: false,
  can_delete: false,
  can_post: false,
  can_view: false,
  can_home: false,
}

const ALL_GRANTED_PERMISSION = {
  can_all: true,
  can_add: true,
  can_edit: true,
  can_delete: true,
  can_post: true,
  can_view: true,
  can_home: true,
}

const ACTION_LABELS = {
  can_all: 'full access',
  can_add: 'add',
  can_edit: 'edit',
  can_delete: 'delete',
  can_post: 'post',
  can_view: 'view',
  can_home: 'home access',
}

/**
 * @param {string} windowName - The menu/window name to check
 * @returns {object} Permission flags + message helper
 *
 * If user.id === 1 (super admin), all permissions are granted
 * and privilege fetching is skipped entirely.
 *
 * @example
 * const { canAdd, canView, message } = usePermission('Sales Invoice')
 * if (!canView) showToast.error(message.view)
 */
const usePermission = (windowName) => {
  const dispatch = useDispatch()

 const userId      = useSelector((state) => state.auth.userData?.id)
const userGroupId = useSelector((state) => state.auth.userData?.usergroupId)

  const { privileges, loading, fetched, error } = useSelector((state) => state.privilege)
//   console.log("🔥 FULL PRIVILEGES OBJECT FROM DB:", privileges);
// console.log("🔥 ALL PERMISSION NAMES:", Object.keys(privileges || {}));

  // ── Check if super admin ─────────────────────────────────────────────────
  const isSuperAdmin = userId === 1

  // ── Only fetch privileges if NOT super admin ─────────────────────────────
  useEffect(() => {
    if (isSuperAdmin) return // skip fetch entirely
    if (userGroupId && !fetched && !loading) {
      dispatch(fetchPrivileges(userGroupId))
    }
  }, [userGroupId, fetched, loading, dispatch, isSuperAdmin])

  const permission = useMemo(() => {
    // Super admin gets everything
    if (isSuperAdmin) {
      return { ...ALL_GRANTED_PERMISSION }
    }

    if (!windowName || !privileges[windowName]) {
      return { ...DEFAULT_PERMISSION }
    }
    return privileges[windowName]
  }, [windowName, privileges, isSuperAdmin])

  // ── Build message object ──────────────────────────────────────────────────
  const message = useMemo(() => {
    const buildMsg = (actionKey) =>
      `You don't have ${ACTION_LABELS[actionKey]} permission for "${windowName}"`

    return {
      all:    buildMsg('can_all'),
      add:    buildMsg('can_add'),
      edit:   buildMsg('can_edit'),
      delete: buildMsg('can_delete'),
      post:   buildMsg('can_post'),
      view:   buildMsg('can_view'),
      home:   buildMsg('can_home'),

      // Dynamic: message.for('can_edit')
      for: (key) => buildMsg(key),
    }
  }, [windowName])

  return {
    canAll:    permission.can_all,
    canAdd:    permission.can_add,
    canEdit:   permission.can_edit,
    canDelete: permission.can_delete,
    canPost:   permission.can_post,
    canView:   permission.can_view,
    canHome:   permission.can_home,

    hasPermission: (key) => !!permission[key],
    permissions: permission,
    message,

    isSuperAdmin,
    loading:  isSuperAdmin ? false : loading,
    fetched:  isSuperAdmin ? true : fetched,
    error:    isSuperAdmin ? null : error,
  }
}

export default usePermission