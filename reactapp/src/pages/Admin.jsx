// src/pages/Admin.jsx
// Level 3+ only page. Backup, restore, and a link to the Users management page.
// NOTE: "Add Professional" and "Add Service" links are gone in P7 — those
// happen on the Professionals/Services pages via edit mode.

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { runBackup, runRestore } from '../assets/api.js'

export default function Admin() {
  const [message, setMessage] = useState(null)
  const [success, setSuccess] = useState(null)

  async function handleBackup() {
    if (!confirm('Back up the current database? This will overwrite backup.db.')) return
    try {
      const res = await runBackup()
      setSuccess(res.ok)
      setMessage(res.message)
    } catch (err) {
      setSuccess(false)
      setMessage(err.response?.data?.message || err.response?.data || err.message)
    }
  }

  async function handleRestore() {
    if (!confirm('Restore the database from backup? This will overwrite company.db.')) return
    try {
      const res = await runRestore()
      setSuccess(res.ok)
      setMessage(res.message)
    } catch (err) {
      setSuccess(false)
      setMessage(err.response?.data?.message || err.response?.data || err.message)
    }
  }

  return (
    <>
      <h1>Admin</h1>
      <p className="lead">Administration tools (level 3+).</p>

      {message && (
        <p className={'form-notice' + (success ? '' : ' form-notice-error')}>
          {message}
        </p>
      )}

      <h2>Users</h2>
      <div className="admin-actions">
        <Link to="/admin-users" className="btn">Manage Users</Link>
      </div>

      <h2>Database</h2>
      <div className="admin-actions">
        <button type="button" className="btn" onClick={handleBackup}>
          Back up database
        </button>
        <button type="button" className="btn btn-warning" onClick={handleRestore}>
          Restore database
        </button>
      </div>
    </>
  )
}
