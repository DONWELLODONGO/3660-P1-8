import { useState } from 'react'
import { Link } from 'react-router-dom'
import HamburgerButton from '../widgets/HamburgerButton.jsx'
import NavLinks from '../containers/NavLinks.jsx'
import navData from '../assets/nav.json'
import adminNavData from '../assets/adminNav.json'

export default function Nav({ admin = false }) {
  const [open, setOpen] = useState(false)
  const linksId = 'primary-nav-links'
  const data = admin ? adminNavData : navData

  return (
    <nav aria-label={admin ? 'Admin navigation' : 'Main navigation'}>
      <div className="nav-container">
        <Link to="/home" className="brand">TechSales Pro</Link>
        <HamburgerButton targetId={linksId} open={open} onToggle={() => setOpen(!open)} />
        <NavLinks
          targetId={linksId}
          open={open}
          links={data}
          onNavigate={() => setOpen(false)}
        />
      </div>
    </nav>
  )
}
