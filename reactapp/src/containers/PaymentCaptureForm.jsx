// src/containers/PaymentCaptureForm.jsx
//
// Stage 2 of the payment flow: once an order id exists, collect card info
// and call POST /capture/{userId}/{orderId}.
// Uses a "show/hide card number" toggle for privacy.

import { useState } from 'react'
import { capturePayment } from '../assets/api.js'

export default function PaymentCaptureForm({ userId, orderId, amount, onComplete }) {
  const [name, setName] = useState('')
  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [securitycode, setSecuritycode] = useState('')
  const [postalcode, setPostalcode] = useState('')
  const [showNumber, setShowNumber] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await capturePayment(userId, orderId, {
        amount,
        name,
        number,
        expiry,
        securitycode,
        postalcode,
      })
      if (res.ok) {
        alert(
          `Payment succeeded! ${res.brand || 'Card'} ending in ${res.last_digits || '****'} was charged $${Number(amount).toFixed(2)}.`,
        )
      } else {
        alert(
          `Payment failed: ${res.description || res.issue || 'unknown error'}`,
        )
      }
      if (onComplete) onComplete(res)
    } catch (err) {
      const data = err.response?.data
      alert(
        'Payment failed: ' +
          (data?.description || data?.message || err.message),
      )
      if (onComplete) onComplete({ ok: false })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="contact-form">
      <h2>Step 2: Enter card information</h2>
      <p className="payment-amount-note">
        Amount to charge: <strong>${Number(amount).toFixed(2)}</strong>
      </p>

      <div className="form-group">
        <label htmlFor="card-name">Cardholder name</label>
        <input
          id="card-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="cc-name"
          required
        />
      </div>

      <div className="form-group">
        <label htmlFor="card-number">Card number</label>
        <div className="card-number-row">
          <input
            id="card-number"
            type={showNumber ? 'text' : 'password'}
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            autoComplete="cc-number"
            inputMode="numeric"
            placeholder="16 digits"
            required
          />
          <button
            type="button"
            className="btn btn-small btn-cancel"
            onClick={() => setShowNumber((s) => !s)}
          >
            {showNumber ? 'Hide' : 'Show'}
          </button>
        </div>
        <small className="form-hint">
          Test card: 4111 1111 1111 1111 (VISA, passes checksum).
        </small>
      </div>

      <div className="form-row-two">
        <div className="form-group">
          <label htmlFor="card-expiry">Expiry (YYYY-MM)</label>
          <input
            id="card-expiry"
            type="text"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            placeholder="2027-12"
            autoComplete="cc-exp"
            pattern="\d{4}-\d{2}"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="card-cvv">Security code</label>
          <input
            id="card-cvv"
            type="password"
            value={securitycode}
            onChange={(e) => setSecuritycode(e.target.value)}
            autoComplete="cc-csc"
            inputMode="numeric"
            required
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="card-postal">Postal code</label>
        <input
          id="card-postal"
          type="text"
          value={postalcode}
          onChange={(e) => setPostalcode(e.target.value)}
          autoComplete="postal-code"
          required
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Processing…' : `Pay $${Number(amount).toFixed(2)}`}
        </button>
      </div>
    </form>
  )
}
