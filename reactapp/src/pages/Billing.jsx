// src/pages/Billing.jsx
//
// Requires level 1+.
// - Level 1 user: sees their own balance + own transactions.
// - Level 2+ user: also sees a user-selector dropdown (can view any user),
//                  and an "Add Transaction" button.

import { useContext, useState } from 'react'
import { AuthContext } from '../contexts/AuthContext.jsx'
import BalanceDisplay from '../containers/BalanceDisplay.jsx'
import TransactionList from '../containers/TransactionList.jsx'
import UserSelector from '../containers/UserSelector.jsx'
import AddTransactionForm from '../containers/AddTransactionForm.jsx'

export default function Billing() {
  const { id: myId, level } = useContext(AuthContext)
  // Level 2+ can switch users; everyone else is locked to themselves.
  const [viewingUserId, setViewingUserId] = useState(myId)
  // Bump this whenever we need to force balance + transactions to reload.
  const [refreshKey, setRefreshKey] = useState(0)

  const isStaff = (level || 0) >= 2

  function handleChanged() {
    setRefreshKey((k) => k + 1)
  }

  return (
    <>
      <h1>Billing</h1>
      <p className="lead">Your balance and transaction history.</p>

      {isStaff && (
        <UserSelector
          selectedId={viewingUserId}
          onChange={(id) => setViewingUserId(id)}
        />
      )}

      <BalanceDisplay userId={viewingUserId} refreshKey={refreshKey} />

      {isStaff && (
        <AddTransactionForm
          userId={viewingUserId}
          onAdded={handleChanged}
        />
      )}

      <TransactionList userId={viewingUserId} refreshKey={refreshKey} />
    </>
  )
}
