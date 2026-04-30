import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './layouts/Layout.jsx'
import AccessRequired from './containers/AccessRequired.jsx'
import Home from './pages/Home.jsx'
import Contact from './pages/Contact.jsx'
import Professionals from './pages/Professionals.jsx'
import Services from './pages/Services.jsx'
import Admin from './pages/Admin.jsx'
import AdminUsers from './pages/AdminUsers.jsx'
import Profile from './pages/Profile.jsx'
import Billing from './pages/Billing.jsx'
import Payment from './pages/Payment.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'

// Guards: redirect to /home if insufficient access
function RequireLevel({ minLevel, children }) {
  return (
    <AccessRequired minLevel={minLevel} redirect="/home">
      {children}
    </AccessRequired>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public */}
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/professionals" element={<Professionals />} />
        <Route path="/services" element={<Services />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Level 1+ (any logged-in user) */}
        <Route
          path="/profile"
          element={<RequireLevel minLevel={1}><Profile /></RequireLevel>}
        />
        <Route
          path="/billing"
          element={<RequireLevel minLevel={1}><Billing /></RequireLevel>}
        />
        <Route
          path="/payment"
          element={<RequireLevel minLevel={1}><Payment /></RequireLevel>}
        />

        {/* Level 3+ only */}
        <Route
          path="/admin"
          element={<RequireLevel minLevel={3}><Admin /></RequireLevel>}
        />
        <Route
          path="/admin-users"
          element={<RequireLevel minLevel={3}><AdminUsers /></RequireLevel>}
        />
      </Route>

      {/* Wildcard -> home */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  )
}
