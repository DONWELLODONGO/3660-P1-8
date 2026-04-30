import { useState, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../contexts/AuthContext.jsx'
import { apiLogin } from '../assets/api.js'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useContext(AuthContext)
  const [form, setForm] = useState({ username: '', password: '' })

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function onSubmit(e) {
    e.preventDefault()
    const res = await apiLogin(form)
    if (res.ok) {
      login({
        token: res.token,
        id: res.id,
        username: res.username,
        firstname: res.firstname,
        lastname: res.lastname,
        level: res.level,
      })
      // Send level 3+ to admin, everyone else to home
      if (res.level >= 3) navigate('/admin')
      else navigate('/home')
    } else {
      alert('Login failed. Please check your username and password.')
    }
  }

  return (
    <>
      <h1>Sign In</h1>
      <p className="lead">Enter your TechSales Pro credentials.</p>

      <form onSubmit={onSubmit} className="contact-form">
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" value={form.username} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" value={form.password} onChange={onChange} required />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn">Sign In</button>
        </div>
      </form>
    </>
  )
}
