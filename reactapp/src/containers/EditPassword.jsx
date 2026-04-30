// src/containers/EditPassword.jsx
//
// Password change form.
//   - Normal users: old password + new password + confirm new password
//   - Level 3+ users editing another user: new password + confirm only
//                                          (no old password required)
//
// Props:
//   userId       - target user id (PATCH /user/<id>/password)
//   requireOld   - if true, old password required and sent as "oldpassword".
//                  Typically true when editing self, false when admin edits
//                  another user.

import { useState } from 'react'
import { updateUserPassword } from '../assets/api.js'

export default function EditPassword({ userId, requireOld = true }) {
  const [oldpw, setOldpw] = useState('')
  const [newpw, setNewpw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    setMessage(null)

    if (newpw.length < 1) {
      setError('New password is required.')
      return
    }
    if (newpw !== confirm) {
      setError('New password and confirmation do not match.')
      return
    }
    if (requireOld && !oldpw) {
      setError('Old password is required.')
      return
    }

    setBusy(true)
    try {
      const payload = { newpassword: newpw }
      if (requireOld) payload.oldpassword = oldpw
      const res = await updateUserPassword(userId, payload)
      if (res && res.ok) {
        setMessage('Password updated.')
        setOldpw('')
        setNewpw('')
        setConfirm('')
      } else {
        setError((res && res.message) || 'Password update failed.')
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || err.message
      if (msg === 'err_oldpassword') {
        setError('Old password is incorrect.')
      } else {
        setError(msg)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="contact-form edit-password-form">
      <h3>Change password</h3>
      {error && <p className="form-notice form-notice-error">{error}</p>}
      {message && <p className="form-notice">{message}</p>}

      {requireOld && (
        <div className="form-group">
          <label>Old password</label>
          <input
            type="password"
            value={oldpw}
            onChange={(e) => setOldpw(e.target.value)}
            autoComplete="current-password"
          />
        </div>
      )}
      <div className="form-group">
        <label>New password</label>
        <input
          type="password"
          value={newpw}
          onChange={(e) => setNewpw(e.target.value)}
          autoComplete="new-password"
        />
      </div>
      <div className="form-group">
        <label>Confirm new password</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
        />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Saving…' : 'Change password'}
        </button>
      </div>
    </form>
  )
}
