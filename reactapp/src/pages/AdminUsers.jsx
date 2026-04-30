// src/pages/AdminUsers.jsx
//
// Level 3+ only. Lists all users and lets the admin edit any of them
// (first/last/username/password via EditProfile, level via EditLevel,
// delete via DeleteButton).

import { useEffect, useState } from 'react'
import { fetchUsers } from '../assets/api.js'
import EditProfile from '../containers/EditProfile.jsx'
import EditLevel from '../containers/EditLevel.jsx'
import DeleteButton from '../containers/DeleteButton.jsx'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [error, setError] = useState(null)

  async function load() {
    try {
      const data = await fetchUsers()
      setUsers(data)
      setError(null)
    } catch (err) {
      const msg = err.response?.data || err.message
      setError('Could not load users: ' + msg)
    }
  }

  useEffect(() => { load() }, [])

  function handleDeleted(id) {
    setUsers((prev) => prev.filter((u) => u.id !== id))
  }

  function handleLevelUpdated(id, newLevel) {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, level: newLevel } : u)))
  }

  return (
    <>
      <h1>Manage Users</h1>
      <p className="lead">
        Edit any user's profile, change their access level, or remove them entirely.
      </p>

      {error && <p className="form-notice form-notice-error">{error}</p>}

      <div className="admin-users-list">
        {users.map((u) => (
          <article key={u.id} className="admin-user-card">
            <header className="admin-user-header">
              <h2>
                {u.firstname} {u.lastname}
                <span className="admin-user-muted"> (#{u.id})</span>
              </h2>
              <div className="admin-user-controls">
                <label>
                  Level:{' '}
                  <EditLevel
                    user={u}
                    onUpdated={(l) => handleLevelUpdated(u.id, l)}
                  />
                </label>
                <DeleteButton
                  endpoint={`/user/${u.id}`}
                  label="Delete user"
                  confirmMessage={`Delete user "${u.username}"? This cannot be undone.`}
                  onDeleted={() => handleDeleted(u.id)}
                  always={true}
                />
              </div>
            </header>
            <EditProfile user={u} isSelf={false} />
          </article>
        ))}
      </div>
    </>
  )
}
