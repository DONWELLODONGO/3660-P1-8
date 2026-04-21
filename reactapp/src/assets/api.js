// src/assets/api.js
// Single source of truth for all backend communication.
// All AJAX + all Flask URLs live here. Auth Bearer token injected from auth.js.

import axios from 'axios'
import { getToken } from './auth.js'

export const apiURL = import.meta.env.DEV
  ? 'http://localhost:5001'
  : '../p6api'

const api = axios.create({ baseURL: apiURL })

// Attach Bearer token automatically when a user is logged in.
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = 'Bearer ' + token
  }
  return config
})

// ---- Fetchers ----
export async function fetchProfessionals() {
  const res = await api.get('/professionals')
  return res.data
}
export async function fetchServices() {
  const res = await api.get('/services')
  return res.data
}

// ---- Mutations ----
export async function addProfessional({ name, imageFile }) {
  const fd = new FormData()
  fd.append('name', name)
  fd.append('image_file', imageFile)
  const res = await api.post('/professionals_add', fd)
  return res.data
}
export async function addCategory({ name, imageFile }) {
  const fd = new FormData()
  fd.append('name', name)
  fd.append('image_file', imageFile)
  const res = await api.post('/services_add_category', fd)
  return res.data
}
export async function addService({ categoryid, servicename }) {
  const fd = new FormData()
  fd.append('categoryid', categoryid)
  fd.append('servicename', servicename)
  const res = await api.post('/services_add', fd)
  return res.data
}
export async function runBackup() {
  const res = await api.post('/data_backup')
  return res.data
}
export async function runRestore() {
  const res = await api.post('/data_restore')
  return res.data
}

// ---- Auth ----
export async function apiRegister({ firstname, lastname, username, password }) {
  const fd = new FormData()
  fd.append('firstname', firstname)
  fd.append('lastname', lastname)
  fd.append('username', username)
  fd.append('password', password)
  // /register returns plain text 'ok' or 'err_*'
  const res = await api.post('/register', fd, { responseType: 'text' })
  return res.data
}

export async function apiLogin({ username, password }) {
  const fd = new FormData()
  fd.append('username', username)
  fd.append('password', password)
  // /login returns JSON on success or plain text on error.
  // We return { ok: bool, ... } in both cases.
  try {
    const res = await api.post('/login', fd)
    // Success path returns JSON
    if (typeof res.data === 'object' && res.data.ok) return res.data
    // If server returned a plain text error (Flask returned string, not jsonify)
    return { ok: false, error: String(res.data) }
  } catch (err) {
    return { ok: false, error: err.response?.data || err.message }
  }
}

export function backendImage(filename) {
  return `${apiURL}/static/images/${filename}`
}
