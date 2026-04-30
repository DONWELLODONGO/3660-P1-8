// src/containers/PaymentOrderForm.jsx
//
// Stage 1 of the payment flow: collect an amount and call POST /order/{userId}.
// On success, the parent is given the returned order id.
//
// Props:
//   userId       - user placing the order
//   onOrderCreated - (orderId: string, amount: number) => void

import { useState } from 'react'
import { createOrder } from '../assets/api.js'

export default function PaymentOrderForm({ userId, onOrderCreated }) {
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()

    const parsed = parseFloat(amount)
    if (Number.isNaN(parsed) || parsed <= 0) {
      alert('Please enter a valid amount greater than zero.')
      return
    }

    setBusy(true)
    try {
      const res = await createOrder(userId, parsed)
      if (res.ok && res.order_id) {
        onOrderCreated(res.order_id, parsed)
      } else {
        alert('Could not create order: ' + (res.message || 'unknown error'))
      }
    } catch (err) {
      alert('Order failed: ' + (err.response?.data?.message || err.message))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="contact-form">
      <h2>Step 1: Enter payment amount</h2>
      <div className="form-group">
        <label htmlFor="pay-amount">Amount (USD)</label>
        <input
          id="pay-amount"
          type="number"
          step="0.01"
          min="0.01"
          placeholder="e.g. 100.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Creating order…' : 'Continue to card entry'}
        </button>
      </div>
    </form>
  )
}
