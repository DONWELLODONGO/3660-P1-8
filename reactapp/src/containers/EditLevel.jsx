// src/containers/EditLevel.jsx
//
// Dropdown for a level 3+ admin to change a user's access level.
// Sends PATCH /user/<id>/level. Only renders if the CURRENT user is level 3+.
//
// Props:
//   user      - { id, level, ... } target user
//   onUpdated - optional callback (newLevel) => void

import { useContext, useState } from 'react'
import { AuthContext } from '../contexts/AuthContext.jsx'
import { updateUserField } from '../assets/api.js'

export default function EditLevel({ user, onUpdated }) {
  const { level: currentLevel } = useContext(AuthContext)
  const [level, setLevel] = useState(user.level)
  const [busy, setBusy] = useState(false)

  // Only level 3+ can change levels at all
  if ((currentLevel || 0) < 3) {
    return <span>{labelForLevel(user.level)}</span>
  }

  async function handleChange(e) {
    const newLevel = parseInt(e.target.value, 10)
    setLevel(newLevel)
    setBusy(true)
    try {
      await updateUserField(user.id, 'level', newLevel)
      if (onUpdated) onUpdated(newLevel)
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || err.message
      alert('Level update failed: ' + msg)
      setLevel(user.level) // revert
    } finally {
      setBusy(false)
    }
  }

  return (
    <select
      className="edit-level-select"
      value={level}
      onChange={handleChange}
      disabled={busy}
    >
      <option value={1}>1 - Client</option>
      <option value={2}>2 - Staff</option>
      <option value={3}>3 - Admin</option>
    </select>
  )
}

function labelForLevel(l) {
  if (l === 1) return 'Client'
  if (l === 2) return 'Staff'
  if (l === 3) return 'Admin'
  return 'Level ' + l
}
