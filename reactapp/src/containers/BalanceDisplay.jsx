// src/containers/BalanceDisplay.jsx
//
// Shows a user's balance, formatted as USD with commas and 2 decimals.
// - Positive balance = user owes money; "Pay" button appears.
// - Negative balance = user has a credit.
// - Zero balance = "paid up".
//
// Props:
//   userId    - user whose balance to fetch
//   refreshKey - any value; when it changes, balance is re-fetched (parent
//                bumps this after a transaction or payment).

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchBalance } from '../assets/api.js'

function formatUSD(n) {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  return sign + abs.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export default function BalanceDisplay({ userId, refreshKey = 0 }) {
  const [balance, setBalance] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setBalance(null)
    setError(null)
    fetchBalance(userId)
      .then((data) => {
        if (cancelled) return
        if (data.ok) setBalance(data.balance)
        else setError(data.message || 'Could not load balance.')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.response?.data?.message || err.message)
      })
    return () => { cancelled = true }
  }, [userId, refreshKey])

  if (error) return <p className="form-notice form-notice-error">{error}</p>
  if (balance === null) return <p>Loading balance…</p>

  const isPositive = balance > 0.005    // user owes
  const isNegative = balance < -0.005   // user has credit
  const isZero = !isPositive && !isNegative

  let label
  if (isPositive) label = 'Amount owed'
  else if (isNegative) label = 'Credit balance'
  else label = 'Balance'

  return (
    <div className={
      'balance-display' +
      (isPositive ? ' balance-owed' : '') +
      (isNegative ? ' balance-credit' : '') +
      (isZero ? ' balance-zero' : '')
    }>
      <div className="balance-label">{label}</div>
      <div className="balance-amount">{formatUSD(balance)}</div>
      {isPositive && (
        <Link to="/payment" className="btn">Pay Now</Link>
      )}
      {isZero && <p className="balance-note">You are paid up — no balance due.</p>}
      {isNegative && <p className="balance-note">You have a credit on file.</p>}
    </div>
  )
}
