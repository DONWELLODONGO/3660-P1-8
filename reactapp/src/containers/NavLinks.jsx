// src/containers/NavLinks.jsx
// Login-aware nav links:
//   - Not logged in: base links + Register + Sign In
//   - Logged in L1+: + Profile
//   - Logged in L2+: + "Edit Mode" / "View Mode" toggle  (no `to`, just toggles shared state)
//   - Logged in L3+: + Admin
//   - Logged in (any level): + welcome + Sign Out  (no Register/Sign In)

import { useContext } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { AuthContext } from '../contexts/AuthContext.jsx'
import { EditContext } from '../contexts/EditContext.jsx'
import AccessRequired from './AccessRequired.jsx'

export default function NavLinks({ targetId, open, links, onNavigate }) {
  const { isLoggedIn, firstname, logout } = useContext(AuthContext)
  const { editMode, toggleEditMode } = useContext(EditContext)
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    if (onNavigate) onNavigate()
    navigate('/home')
  }

  function handleToggleEdit() {
    toggleEditMode()
    if (onNavigate) onNavigate()
  }

  return (
    <ul id={targetId} className={'nav-links' + (open ? ' show' : '')}>
      {links.map((link) => (
        <li key={link.url}>
          <NavLink to={link.url} onClick={onNavigate}>
            {link.label}
          </NavLink>
        </li>
      ))}

      {/* Profile link (any logged in user) */}
      <AccessRequired minLevel={1}>
        <li>
          <NavLink to="/profile" onClick={onNavigate}>Profile</NavLink>
        </li>
      </AccessRequired>

      {/* Billing link (any logged in user) */}
      <AccessRequired minLevel={1}>
        <li>
          <NavLink to="/billing" onClick={onNavigate}>Billing</NavLink>
        </li>
      </AccessRequired>

      {/* Edit / View mode toggle (level 2+) - no `to`, just button */}
      <AccessRequired minLevel={2}>
        <li>
          <button
            type="button"
            className="nav-link-button"
            onClick={handleToggleEdit}
          >
            {editMode ? 'View Mode' : 'Edit Mode'}
          </button>
        </li>
      </AccessRequired>

      {/* Admin link (level 3+ only in P7) */}
      <AccessRequired minLevel={3}>
        <li>
          <NavLink to="/admin" onClick={onNavigate}>Admin</NavLink>
        </li>
      </AccessRequired>

      {!isLoggedIn && (
        <>
          <li><NavLink to="/register" onClick={onNavigate}>Sign Up</NavLink></li>
          <li><NavLink to="/login" onClick={onNavigate}>Sign In</NavLink></li>
        </>
      )}

      {isLoggedIn && (
        <>
          <li className="nav-welcome">Hi, {firstname}</li>
          <li>
            <button
              type="button"
              className="nav-link-button"
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </li>
        </>
      )}
    </ul>
  )
}
