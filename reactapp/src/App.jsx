import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './layouts/Layout.jsx'
import Home from './pages/Home.jsx'
import Contact from './pages/Contact.jsx'
import Professionals from './pages/Professionals.jsx'
import Services from './pages/Services.jsx'
import Admin from './pages/Admin.jsx'
import ProfessionalsAdd from './pages/ProfessionalsAdd.jsx'
import ServicesAdd from './pages/ServicesAdd.jsx'

export default function App() {
  return (
    <Routes>
      {/* Main layout wraps public pages */}
      <Route element={<Layout admin={false} />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/professionals" element={<Professionals />} />
        <Route path="/services" element={<Services />} />
      </Route>

      {/* Admin layout wraps admin pages */}
      <Route element={<Layout admin={true} />}>
        <Route path="/admin" element={<Admin />} />
        <Route path="/professionals_add" element={<ProfessionalsAdd />} />
        <Route path="/services_add" element={<ServicesAdd />} />
      </Route>

      {/* Wildcard redirects to home (no layout) */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
