// src/assets/api.js
// Single source of truth for all backend communication.
// apiURL switches between dev (local Flask on :5001) and prod (../p5api on webhost).

import axios from 'axios'

// Dev mode (npm run dev) = local Flask. Prod (built+deployed) = ../p5api.
export const apiURL = import.meta.env.DEV
  ? 'http://localhost:5001'
  : '../p5api'

const api = axios.create({ baseURL: apiURL })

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

// Build back-end image URLs (professionals/categories served from Flask static/)
export function backendImage(filename) {
  return `${apiURL}/static/images/${filename}`
}
