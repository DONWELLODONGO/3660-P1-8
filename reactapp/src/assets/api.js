// src/assets/api.js
// Single source of truth for all backend communication.
// All AJAX + all Flask URLs live here. Auth Bearer token injected from auth.js.

import axios from 'axios'
import { getToken } from './auth.js'

export const apiURL = import.meta.env.DEV
  ? 'http://localhost:5001'
  : '../p8api'

const api = axios.create({ baseURL: apiURL })

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = 'Bearer ' + token
  }
  return config
})

// ================================================================
// Reads
// ================================================================

export async function fetchProfessionals() {
  const res = await api.get('/professionals')
  return res.data
}

export async function fetchServices() {
  const res = await api.get('/services')
  return res.data
}

export async function fetchUsers() {
  const res = await api.get('/users')
  return res.data
}

// ================================================================
// Professionals: POST / PATCH / PUT / DELETE
// ================================================================

export async function addProfessional({ name, imageFile }) {
  const fd = new FormData()
  fd.append('name', name)
  fd.append('image_file', imageFile)
  const res = await api.post('/professionals', fd)
  return res.data
}

export async function updateProfessionalField(id, field, value) {
  const fd = new FormData()
  fd.append(field, value)
  const res = await api.patch(`/professional/${id}/${field}`, fd)
  return res.data
}

export async function updateProfessionalImage(id, imageFile) {
  const fd = new FormData()
  fd.append('image_file', imageFile)
  const res = await api.put(`/professional/${id}/image_file`, fd)
  return res.data
}

export async function deleteProfessional(id) {
  const res = await api.delete(`/professional/${id}`)
  return res.data
}

// ================================================================
// Services: POST / PATCH / DELETE
// ================================================================

export async function addService({ categoryid, servicename }) {
  const fd = new FormData()
  fd.append('categoryid', categoryid)
  fd.append('servicename', servicename)
  const res = await api.post('/services', fd)
  return res.data
}

export async function updateServiceField(id, field, value) {
  const fd = new FormData()
  fd.append('value', value)
  const res = await api.patch(`/service/${id}/${field}`, fd)
  return res.data
}

export async function deleteService(id) {
  const res = await api.delete(`/service/${id}`)
  return res.data
}

// ================================================================
// Service Categories: POST / PATCH / PUT / DELETE
// ================================================================

export async function addCategory({ name, imageFile }) {
  const fd = new FormData()
  fd.append('name', name)
  fd.append('image_file', imageFile)
  const res = await api.post('/services_categories', fd)
  return res.data
}

export async function updateCategoryField(id, field, value) {
  const fd = new FormData()
  fd.append(field, value)
  const res = await api.patch(`/service_category/${id}/${field}`, fd)
  return res.data
}

export async function updateCategoryImage(id, imageFile) {
  const fd = new FormData()
  fd.append('image_file', imageFile)
  const res = await api.put(`/service_category/${id}/image_file`, fd)
  return res.data
}

export async function deleteCategory(id) {
  const res = await api.delete(`/service_category/${id}`)
  return res.data
}

// ================================================================
// Users: POST (register) / PATCH / DELETE
// ================================================================

export async function updateUserField(id, field, value) {
  const fd = new FormData()
  fd.append('value', value)
  const res = await api.patch(`/user/${id}/${field}`, fd)
  return res.data
}

export async function updateUserPassword(id, { oldpassword, newpassword }) {
  const fd = new FormData()
  if (oldpassword !== undefined && oldpassword !== null) {
    fd.append('oldpassword', oldpassword)
  }
  fd.append('newpassword', newpassword)
  const res = await api.patch(`/user/${id}/password`, fd)
  return res.data
}

export async function deleteUser(id) {
  const res = await api.delete(`/user/${id}`)
  return res.data
}

// ================================================================
// Backup / Restore
// ================================================================

export async function runBackup() {
  const res = await api.post('/data_backup')
  return res.data
}

export async function runRestore() {
  const res = await api.post('/data_restore')
  return res.data
}

// ================================================================
// Auth
// ================================================================

export async function apiRegister({ firstname, lastname, username, password }) {
  const fd = new FormData()
  fd.append('firstname', firstname)
  fd.append('lastname', lastname)
  fd.append('username', username)
  fd.append('password', password)
  // POST /users returns plain text 'ok' or 'err_*' (matches P6 register)
  const res = await api.post('/users', fd, { responseType: 'text' })
  return res.data
}

export async function apiLogin({ username, password }) {
  const fd = new FormData()
  fd.append('username', username)
  fd.append('password', password)
  try {
    const res = await api.post('/login', fd)
    if (typeof res.data === 'object' && res.data.ok) return res.data
    return { ok: false, error: String(res.data) }
  } catch (err) {
    return { ok: false, error: err.response?.data || err.message }
  }
}

// ================================================================
// Helpers
// ================================================================

export function backendImage(filename) {
  // Cache-bust with timestamp so updated images show immediately
  return `${apiURL}/static/images/${filename}`
}

export function backendImageFresh(filename) {
  return `${apiURL}/static/images/${filename}?t=${Date.now()}`
}

// ================================================================
// P8: Contact
// ================================================================

export async function sendContact({ subject, message }) {
  const fd = new FormData()
  fd.append('subject', subject)
  fd.append('message', message)
  const res = await api.post('/contact', fd)
  return res.data
}

// ================================================================
// P8: Billing / transactions
// ================================================================

export async function fetchBalance(userId) {
  const res = await api.get(`/balance/user/${userId}`)
  return res.data
}

export async function fetchTransactions(userId, limitstart = 0) {
  const res = await api.get(`/transactions/user/${userId}`, {
    params: { limitstart },
  })
  return res.data
}

export async function addTransaction(userId, { ttype, amount, memo, paymenttype, paymentnumber }) {
  const fd = new FormData()
  fd.append('ttype', ttype)
  fd.append('amount', amount)
  if (memo !== undefined) fd.append('memo', memo)
  if (paymenttype !== undefined) fd.append('paymenttype', paymenttype)
  if (paymentnumber !== undefined) fd.append('paymentnumber', paymentnumber)
  const res = await api.post(`/transactions/user/${userId}`, fd)
  return res.data
}

// ================================================================
// P8: Payments (Fakepay)
// ================================================================

export async function createOrder(userId, amount) {
  const fd = new FormData()
  fd.append('amount', amount)
  const res = await api.post(`/order/${userId}`, fd)
  return res.data
}

export async function capturePayment(userId, orderId, { amount, name, number, expiry, securitycode, postalcode }) {
  const fd = new FormData()
  fd.append('amount', amount)
  fd.append('name', name)
  fd.append('number', number)
  fd.append('expiry', expiry)
  fd.append('securitycode', securitycode)
  fd.append('postalcode', postalcode)
  const res = await api.post(`/capture/${userId}/${orderId}`, fd)
  return res.data
}
