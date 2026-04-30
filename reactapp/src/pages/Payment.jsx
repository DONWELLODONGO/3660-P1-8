// src/pages/Payment.jsx
//
// Two-stage payment:
//   1. PaymentOrderForm   -> POST /order/{userId} -> stores order_id
//   2. PaymentCaptureForm -> POST /capture/{userId}/{order_id}
//
// Level 2+ users get a UserSelector to pick whose balance to pay, but
// that selector is HIDDEN once an order id exists (so they can't switch
// mid-transaction).

import { useContext, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthContext } from '../contexts/AuthContext.jsx'
import UserSelector from '../containers/UserSelector.jsx'
import PaymentOrderForm from '../containers/PaymentOrderForm.jsx'
import PaymentCaptureForm from '../containers/PaymentCaptureForm.jsx'

export default function Payment() {
  const { id: myId, level } = useContext(AuthContext)
  const navigate = useNavigate()

  const [targetUserId, setTargetUserId] = useState(myId)
  const [orderId, setOrderId] = useState(null)
  const [amount, setAmount] = useState(null)

  const isStaff = (level || 0) >= 2

  function handleOrderCreated(id, amt) {
    setOrderId(id)
    setAmount(amt)
  }

  function handleCaptureComplete(result) {
    // Whether success or fail, go back to billing so the user sees
    // their updated balance + new transaction.
    navigate('/billing')
  }

  return (
    <>
      <h1>Make a Payment</h1>
      <p className="lead">Securely pay your outstanding balance.</p>

      {/* User selector only shown BEFORE order exists. Level 2+ only. */}
      {isStaff && !orderId && (
        <UserSelector
          selectedId={targetUserId}
          onChange={(id) => setTargetUserId(id)}
        />
      )}

      {!orderId ? (
        <PaymentOrderForm
          userId={targetUserId}
          onOrderCreated={handleOrderCreated}
        />
      ) : (
        <>
          <p className="payment-order-info">
            Order #{orderId} created. Please enter your card details below.
          </p>
          <PaymentCaptureForm
            userId={targetUserId}
            orderId={orderId}
            amount={amount}
            onComplete={handleCaptureComplete}
          />
        </>
      )}
    </>
  )
}
