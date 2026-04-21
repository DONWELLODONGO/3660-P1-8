import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Nav from './Nav.jsx'
import Footer from './Footer.jsx'

const COMPANY = 'TechSales Pro'

// Map routes -> page titles (front-end data-driven per rubric)
const PAGE_TITLES = {
  '/home': 'Home',
  '/contact': 'Contact',
  '/professionals': 'Professionals',
  '/services': 'Services',
  '/admin': 'Admin',
  '/professionals_add': 'Add Professional',
  '/services_add': 'Add Service',
}

export default function Layout({ admin = false }) {
  const location = useLocation()

  useEffect(() => {
    const page = PAGE_TITLES[location.pathname] || 'Home'
    document.title = `${COMPANY} - ${page}`
  }, [location.pathname])

  return (
    <>
      <header>
        <Nav admin={admin} />
      </header>
      <main>
        <Outlet />
      </main>
      <footer>
        <Footer />
      </footer>
    </>
  )
}
