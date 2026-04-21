import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRegister } from '../assets/api.js'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    firstname: '', lastname: '', username: '', password: '', confirmation: '',
  })

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  async function onSubmit(e) {
    e.preventDefault()
    if (form.password !== form.confirmation) {
      alert('Passwords do not match. Please try again.')
      return
    }
    try {
      const res = await apiRegister({
        firstname: form.firstname,
        lastname:  form.lastname,
        username:  form.username,
        password:  form.password,
      })
      const text = String(res).trim()
      if (text === 'ok') {
        alert('Registration successful! Please sign in.')
        navigate('/login')
      } else if (text === 'err_db') {
        alert('That username is already taken. Please pick another.')
      } else if (text === 'err_missing') {
        alert('All fields are required.')
      } else {
        alert('Registration failed: ' + text)
      }
    } catch (err) {
      alert('Registration failed: ' + (err.response?.data || err.message))
    }
  }

  return (
    <>
      <h1>Register</h1>
      <p className="lead">Create a new TechSales Pro account.</p>

      <form onSubmit={onSubmit} className="contact-form">
        <div className="form-group">
          <label htmlFor="firstname">First name</label>
          <input id="firstname" name="firstname" value={form.firstname} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="lastname">Last name</label>
          <input id="lastname" name="lastname" value={form.lastname} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" value={form.username} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" value={form.password} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="confirmation">Confirm password</label>
          <input id="confirmation" name="confirmation" type="password" value={form.confirmation} onChange={onChange} required />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn">Register</button>
        </div>
      </form>
    </>
  )
}
