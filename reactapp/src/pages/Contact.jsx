import { useState } from 'react'

export default function Contact() {
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({ name: '', subject: '', message: '' })

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  function onSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    setForm({ name: '', subject: '', message: '' })
  }

  return (
    <>
      <h1>Contact Us</h1>
      <p className="lead">
        Fill out the form below and a member of the TechSales Pro team will
        be in touch. (Form is not yet wired to a backend.)
      </p>

      {submitted && (
        <p className="form-notice">
          Thanks! Your message has been received.
        </p>
      )}

      <form onSubmit={onSubmit} className="contact-form" noValidate={false}>
        <div className="form-group">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" value={form.name} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="subject">Subject</label>
          <input id="subject" name="subject" value={form.subject} onChange={onChange} required />
        </div>
        <div className="form-group">
          <label htmlFor="message">Message</label>
          <textarea id="message" name="message" rows="5" value={form.message} onChange={onChange} required />
        </div>
        <button type="submit" className="btn">Send</button>
      </form>
    </>
  )
}
