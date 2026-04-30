import { useState } from 'react'
import { Link } from 'react-router-dom'
import HamburgerButton from '../widgets/HamburgerButton.jsx'
import NavLinks from '../containers/NavLinks.jsx'
import navData from '../assets/nav.json'

export default function Nav() {
  const [open, setOpen] = useState(false)
  const linksId = 'primary-nav-links'

  return (
    <nav aria-label="Main navigation">
      <div className="nav-container">
        <Link to="/home" className="brand">TechSales Pro</Link>
        <HamburgerButton targetId={linksId} open={open} onToggle={() => setOpen(!open)} />
        <NavLinks
          targetId={linksId}
          open={open}
          links={navData}
          onNavigate={() => setOpen(false)}
        />
      </div>
    </nav>
  )
}
