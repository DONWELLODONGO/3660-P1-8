// src/pages/Contact.jsx
// Contact form sends real emails via the backend's /contact route.

import { useState } from 'react'
import { sendContact } from '../assets/api.js'

export default function Contact() {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState(null)   // 'ok' | 'err' | null
  const [statusMsg, setStatusMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus(null)
    setStatusMsg('')

    if (!subject.trim() || !message.trim()) {
      setStatus('err')
      setStatusMsg('Please fill out both the subject and message.')
      return
    }

    setBusy(true)
    try {
      const res = await sendContact({
        subject: subject.trim(),
        message: message.trim(),
      })
      if (res.ok) {
        setStatus('ok')
        setStatusMsg('Your message has been sent. Thanks for reaching out!')
        setSubject('')
        setMessage('')
      } else {
        setStatus('err')
        setStatusMsg(
          res.message === 'err_email'
            ? 'Sorry — we could not send your message. Please try again later.'
            : (res.message || 'Could not send message.'),
        )
      }
    } catch (err) {
      setStatus('err')
      setStatusMsg(
        err.response?.data?.message ||
        'Could not send your message. Please try again later.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Contact Us</h1>
      <p className="lead">
        Have a question, a sales inquiry, or feedback? Send us a message —
        we read every email.
      </p>

      {status === 'ok' && (
        <p className="form-notice">{statusMsg}</p>
      )}
      {status === 'err' && (
        <p className="form-notice form-notice-error">{statusMsg}</p>
      )}

      <form onSubmit={handleSubmit} className="contact-form">
        <div className="form-group">
          <label htmlFor="contact-subject">Subject</label>
          <input
            id="contact-subject"
            type="text"
            maxLength={200}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="contact-message">Message</label>
          <textarea
            id="contact-message"
            rows={8}
            maxLength={5000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn" disabled={busy}>
            {busy ? 'Sending…' : 'Send Message'}
          </button>
        </div>
      </form>
    </>
  )
}
