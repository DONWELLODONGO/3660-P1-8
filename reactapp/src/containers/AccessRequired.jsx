// src/containers/AccessRequired.jsx
// Gates child content based on login level.
//   <AccessRequired minLevel={2}>...</AccessRequired>                → hides children if unauthorized
//   <AccessRequired minLevel={2} redirect="/home">...</AccessRequired> → redirects if unauthorized

import { useContext } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthContext } from '../contexts/AuthContext.jsx'

export default function AccessRequired({ minLevel = 1, redirect, children }) {
  const { isLoggedIn, level } = useContext(AuthContext)
  const ok = isLoggedIn && level >= minLevel

  if (ok) return <>{children}</>
  if (redirect) return <Navigate to={redirect} replace />
  return null
}
