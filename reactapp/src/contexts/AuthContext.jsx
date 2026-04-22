// src/contexts/AuthContext.jsx
// Shared auth state across the entire React app.
// ONLY this file imports from auth.js; components use AuthContext.

import { createContext, useState, useEffect } from 'react'
import {
  saveAuth,
  loadAuth,
  clearAuth,
  isExpired,
  updateAuthField,
} from '../assets/auth.js'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const existing = loadAuth()
    if (!existing) return null
    if (isExpired()) {
      clearAuth()
      return null
    }
    return existing
  })

  // Auto-expire: re-check periodically
  useEffect(() => {
    const id = setInterval(() => {
      if (auth && isExpired()) {
        clearAuth()
        setAuth(null)
      }
    }, 60 * 1000)
    return () => clearInterval(id)
  }, [auth])

  function login(info) {
    saveAuth(info)
    setAuth(info)
  }

  function logout() {
    clearAuth()
    setAuth(null)
  }

  /**
   * Update a single field in the stored auth info AND in context state.
   * Used when the current user edits their own firstname / lastname / username
   * on the Profile page — we want the nav greeting to update immediately.
   */
  function updateField(field, value) {
    const merged = updateAuthField(field, value)
    if (merged) setAuth(merged)
  }

  const value = {
    token: auth?.token || null,
    id: auth?.id || null,
    username: auth?.username || null,
    firstname: auth?.firstname || null,
    lastname: auth?.lastname || null,
    level: auth?.level || 0,
    isLoggedIn: !!auth,
    login,
    logout,
    updateField,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
