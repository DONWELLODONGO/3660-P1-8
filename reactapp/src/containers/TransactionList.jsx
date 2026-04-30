// src/containers/TransactionList.jsx
//
// Shows up to 5 transactions at a time for one user, in reverse date order.
// If more than 5 transactions exist, shows Previous / Next buttons and a
// "Showing X to Y of Z transactions" indicator.
//
// Props:
//   userId    - whose transactions to show
//   refreshKey - bump to trigger refetch (from parent after add/payment)

import { useEffect, useState } from 'react'
import { fetchTransactions } from '../assets/api.js'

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

function formatDate(iso) {
  if (!iso) return ''
  // Backend stores "YYYY-MM-DD HH:MM:SS"; pull just the date for display.
  return iso.slice(0, 10)
}

export default function TransactionList({ userId, refreshKey = 0 }) {
  const [data, setData] = useState(null)
  const [limitstart, setLimitstart] = useState(0)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  // Reset to first page when user changes
  useEffect(() => {
    setLimitstart(0)
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setLoading(true)
    setError(null)
    fetchTransactions(userId, limitstart)
      .then((res) => {
        if (cancelled) return
        if (res.ok) setData(res)
        else setError(res.message || 'Could not load transactions.')
      })
      .catch((err) => {
        if (cancelled) return
        setError(err.response?.data?.message || err.message)
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [userId, limitstart, refreshKey])

  if (error) return <p className="form-notice form-notice-error">{error}</p>
  if (!data) return <p>Loading transactions…</p>

  const { transactions, total, limit } = data
  const shownFrom = total === 0 ? 0 : limitstart + 1
  const shownTo = Math.min(limitstart + transactions.length, total)
  const hasPrev = limitstart > 0
  const hasNext = limitstart + limit < total

  function goPrev() {
    setLimitstart(Math.max(0, limitstart - limit))
  }
  function goNext() {
    if (hasNext) setLimitstart(limitstart + limit)
  }

  return (
    <div className="transaction-list">
      <h2>Transaction History</h2>

      {total > 0 && (
        <div className="transaction-nav">
          <button type="button" className="btn btn-small" disabled={!hasPrev || loading} onClick={goPrev}>
            ← Previous
          </button>
          <span className="transaction-nav-info">
            Showing {shownFrom} to {shownTo} of {total} transaction{total === 1 ? '' : 's'}
          </span>
          <button type="button" className="btn btn-small" disabled={!hasNext || loading} onClick={goNext}>
            Next →
          </button>
        </div>
      )}

      {total === 0 ? (
        <p>No transactions yet.</p>
      ) : (
        <table className="transaction-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Memo</th>
              <th>Payment</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} className={'transaction-row tx-' + t.ttype}>
                <td>{formatDate(t.date)}</td>
                <td className="tx-type">{t.ttype}</td>
                <td className={
                  'tx-amount ' + (t.amount < 0 ? 'tx-amount-neg' : 'tx-amount-pos')
                }>
                  {formatUSD(t.amount)}
                </td>
                <td>{t.memo || <span className="tx-muted">—</span>}</td>
                <td>
                  {t.paymenttype
                    ? <>{t.paymenttype} {t.paymentnumber}</>
                    : <span className="tx-muted">—</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
