// src/contexts/AuthContext.jsx
// Shared auth state across the entire React app.
// ONLY this file imports from auth.js; components use AuthContext.

import { createContext, useState, useEffect } from 'react'
import { saveAuth, loadAuth, clearAuth, isExpired } from '../assets/auth.js'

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
    // info = { token, username, firstname, lastname, level }
    saveAuth(info)
    setAuth(info)
  }

  function logout() {
    clearAuth()
    setAuth(null)
  }

  const value = {
    token: auth?.token || null,
    username: auth?.username || null,
    firstname: auth?.firstname || null,
    lastname: auth?.lastname || null,
    level: auth?.level || 0,
    isLoggedIn: !!auth,
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
