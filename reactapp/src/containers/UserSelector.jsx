// src/containers/UserSelector.jsx
//
// Dropdown listing all users. Only renders for level 2+ users.
// Used by Billing page and Payment page (before order is placed).
//
// Props:
//   selectedId - currently selected user id (number)
//   onChange   - (newUserId: number) => void
//
// Pulls the list from GET /users. For level 2 users the API returns names
// only (id/firstname/lastname); for level 3+ it returns full user records.

import { useContext, useEffect, useState } from 'react'
import { fetchUsers } from '../assets/api.js'
import { AuthContext } from '../contexts/AuthContext.jsx'

export default function UserSelector({ selectedId, onChange }) {
  const { level } = useContext(AuthContext)
  const [users, setUsers] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    if ((level || 0) < 2) return
    let cancelled = false
    fetchUsers()
      .then((data) => { if (!cancelled) setUsers(data) })
      .catch((err) => {
        if (cancelled) return
        setError(err.response?.data?.message || err.message)
      })
    return () => { cancelled = true }
  }, [level])

  if ((level || 0) < 2) return null

  if (error) {
    return <p className="form-notice form-notice-error">Could not load users: {error}</p>
  }

  return (
    <div className="user-selector">
      <label htmlFor="user-select">Viewing user: </label>
      <select
        id="user-select"
        value={selectedId ?? ''}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.firstname} {u.lastname} (#{u.id})
          </option>
        ))}
      </select>
    </div>
  )
}
