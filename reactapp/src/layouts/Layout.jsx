import { Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Nav from './Nav.jsx'
import Footer from './Footer.jsx'

const COMPANY = 'TechSales Pro'

const PAGE_TITLES = {
  '/home': 'Home',
  '/contact': 'Contact',
  '/professionals': 'Professionals',
  '/services': 'Services',
  '/admin': 'Admin',
  '/admin-users': 'Manage Users',
  '/profile': 'Profile',
  '/billing': 'Billing',
  '/payment': 'Make a Payment',
  '/login': 'Sign In',
  '/register': 'Sign Up',
}

export default function Layout() {
  const location = useLocation()

  useEffect(() => {
    const page = PAGE_TITLES[location.pathname] || 'Home'
    document.title = `${COMPANY} - ${page}`
  }, [location.pathname])

  return (
    <>
      <header>
        <Nav />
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
