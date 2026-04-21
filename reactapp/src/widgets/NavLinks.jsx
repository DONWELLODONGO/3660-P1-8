import { NavLink } from 'react-router-dom'

export default function NavLinks({ targetId, open, links, onNavigate }) {
  return (
    <ul id={targetId} className={'nav-links' + (open ? ' show' : '')}>
      {links.map((link) => (
        <li key={link.url}>
          <NavLink to={link.url} onClick={onNavigate}>
            {link.label}
          </NavLink>
        </li>
      ))}
    </ul>
  )
}
