// src/containers/AddTransactionForm.jsx
//
// Level 2+ only. Collapsible form (toggled via an "Add transaction" button)
// for creating a new transaction for the given userId.
//
// Transaction types:
//   charge, credit, payment, refund, adjustment, note
// Positive amount = debit to user. Negative = credit / payment.

import { useState } from 'react'
import { addTransaction } from '../assets/api.js'

const TTYPES = ['charge', 'credit', 'payment', 'refund', 'adjustment', 'note']

export default function AddTransactionForm({ userId, onAdded }) {
  const [open, setOpen] = useState(false)
  const [ttype, setTtype] = useState('charge')
  const [amount, setAmount] = useState('')
  const [memo, setMemo] = useState('')
  const [paymenttype, setPaymenttype] = useState('')
  const [paymentnumber, setPaymentnumber] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  function reset() {
    setTtype('charge')
    setAmount('')
    setMemo('')
    setPaymenttype('')
    setPaymentnumber('')
    setError(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)

    const parsedAmount = parseFloat(amount)
    if (Number.isNaN(parsedAmount)) {
      setError('Please enter a valid amount.')
      return
    }

    setBusy(true)
    try {
      await addTransaction(userId, {
        ttype,
        amount: parsedAmount,
        memo,
        paymenttype,
        paymentnumber,
      })
      reset()
      setOpen(false)
      if (onAdded) onAdded()
    } catch (err) {
      setError(err.response?.data?.message || err.message)
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <div className="add-transaction-toggle">
        <button type="button" className="btn" onClick={() => setOpen(true)}>
          + Add Transaction
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="contact-form add-transaction-form">
      <h3>Add Transaction</h3>
      {error && <p className="form-notice form-notice-error">{error}</p>}

      <div className="form-group">
        <label htmlFor="tx-ttype">Type</label>
        <select id="tx-ttype" value={ttype} onChange={(e) => setTtype(e.target.value)}>
          {TTYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="form-group">
        <label htmlFor="tx-amount">Amount (USD)</label>
        <input
          id="tx-amount"
          type="number"
          step="0.01"
          placeholder="e.g. 49.99 or -25.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
        <small className="form-hint">
          Positive = charge to user. Negative = credit or payment to user.
        </small>
      </div>

      <div className="form-group">
        <label htmlFor="tx-memo">Memo (optional)</label>
        <input
          id="tx-memo"
          type="text"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="tx-paymenttype">Payment type (optional)</label>
        <input
          id="tx-paymenttype"
          type="text"
          placeholder="e.g. VISA, cash, check"
          value={paymenttype}
          onChange={(e) => setPaymenttype(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label htmlFor="tx-paymentnumber">Payment number (optional)</label>
        <input
          id="tx-paymentnumber"
          type="text"
          placeholder="e.g. last 4 digits or check #"
          value={paymentnumber}
          onChange={(e) => setPaymentnumber(e.target.value)}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Adding…' : 'Add Transaction'}
        </button>
        <button
          type="button"
          className="btn btn-cancel"
          onClick={() => { setOpen(false); reset() }}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
