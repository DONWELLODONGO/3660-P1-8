// src/containers/NavLinks.jsx
// Login-aware nav links:
//   - Not logged in: base links + Register + Sign In
//   - Logged in any level: base links + welcome + Sign Out  (no Register/Sign In)
//   - Logged in level >= 2: + Admin link (via AccessRequired)

import { useContext } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { AuthContext } from '../contexts/AuthContext.jsx'
import AccessRequired from './AccessRequired.jsx'

export default function NavLinks({ targetId, open, links, onNavigate }) {
  const { isLoggedIn, firstname, logout } = useContext(AuthContext)
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    if (onNavigate) onNavigate()
    navigate('/home')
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

      {/* Admin link shown only if logged in AND level >= 2 */}
      <AccessRequired minLevel={2}>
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
