// src/assets/auth.js
// The ONLY place in the React app that touches localStorage.
// AuthContext uses these functions; nothing else should import from here.

const STORAGE_KEY = 'techsalespro_auth'

export function saveAuth(info) {
  // info = { token, username, firstname, lastname, level }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(info))
}

export function loadAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export function clearAuth() {
  localStorage.removeItem(STORAGE_KEY)
}

export function getToken() {
  const a = loadAuth()
  return a ? a.token : null
}

// JWT tokens are 3 base64url segments separated by dots.
// Middle segment contains payload including exp (unix seconds).
export function isExpired() {
  const tok = getToken()
  if (!tok) return true
  try {
    const parts = tok.split('.')
    if (parts.length !== 3) return true
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - b64.length % 4) % 4)
    const payload = JSON.parse(atob(padded))
    if (!payload.exp) return false
    return Date.now() / 1000 >= payload.exp
  } catch {
    return true
  }
}
