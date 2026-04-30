// src/containers/DeleteButton.jsx
//
// Small delete button that only renders when edit mode is on (or `always`).
// Sends a DELETE request to the given endpoint; on success, calls onDeleted.
// Confirms with window.confirm before firing the request.

import { useContext, useState } from 'react'
import axios from 'axios'
import { apiURL } from '../assets/api.js'
import { getToken } from '../assets/auth.js'
import { EditContext } from '../contexts/EditContext.jsx'

export default function DeleteButton({
  endpoint,
  onDeleted,
  label = 'Delete',
  confirmMessage = 'Delete this item? This cannot be undone.',
  always = false,
  className = 'btn btn-warning btn-small',
}) {
  const { editMode } = useContext(EditContext)
  const active = always || editMode
  const [busy, setBusy] = useState(false)

  if (!active) return null

  async function handleClick() {
    if (!confirm(confirmMessage)) return
    setBusy(true)
    try {
      await axios.delete(`${apiURL}${endpoint}`, {
        headers: {
          Authorization: 'Bearer ' + (getToken() || ''),
        },
      })
      if (onDeleted) onDeleted()
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || err.message
      alert('Delete failed: ' + msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      className={className}
      onClick={handleClick}
      disabled={busy}
    >
      {busy ? 'Deleting…' : label}
    </button>
  )
}
