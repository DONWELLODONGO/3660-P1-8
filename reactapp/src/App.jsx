import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './layouts/Layout.jsx'
import AccessRequired from './containers/AccessRequired.jsx'
import Home from './pages/Home.jsx'
import Contact from './pages/Contact.jsx'
import Professionals from './pages/Professionals.jsx'
import Services from './pages/Services.jsx'
import Admin from './pages/Admin.jsx'
import ProfessionalsAdd from './pages/ProfessionalsAdd.jsx'
import ServicesAdd from './pages/ServicesAdd.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'

// Guard admin pages: redirect to /home if user is below level 2.
function RequireAdmin({ children }) {
  return (
    <AccessRequired minLevel={2} redirect="/home">
      {children}
    </AccessRequired>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Main layout (public + login/register) */}
      <Route element={<Layout admin={false} />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/professionals" element={<Professionals />} />
        <Route path="/services" element={<Services />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Admin layout - gated by RequireAdmin (redirects <level-2 users home) */}
      <Route element={<Layout admin={true} />}>
        <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
        <Route path="/professionals_add" element={<RequireAdmin><ProfessionalsAdd /></RequireAdmin>} />
        <Route path="/services_add" element={<RequireAdmin><ServicesAdd /></RequireAdmin>} />
      </Route>

      {/* Wildcard redirects home, no layout */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
