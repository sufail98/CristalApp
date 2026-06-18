import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useSelector } from 'react-redux'

const PrivateRoute = () => {
  const auth = useSelector((state) => state.auth)

  // Check if user is logged in
  if (!auth.isLoggedIn || !auth.token) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export default PrivateRoute