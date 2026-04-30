// src/containers/ServicesAddForm.jsx
//
// Small inline form to add a single service under a specific category.
// Used inside ServicesList per category when editMode is on.

import { useState } from 'react'
import { addService } from '../assets/api.js'

export default function ServicesAddForm({ categoryId, onSuccess }) {
  const [servicename, setServicename] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const trimmed = servicename.trim()
    if (!trimmed) {
      alert('Service name is required.')
      return
    }
    setBusy(true)
    try {
      await addService({ categoryid: categoryId, servicename: trimmed })
      setServicename('')
      onSuccess && onSuccess()
    } catch (err) {
      const msg = err.response?.data?.message || err.message
      alert(msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="inline-form">
      <input
        type="text"
        placeholder="New service name"
        value={servicename}
        onChange={(e) => setServicename(e.target.value)}
        required
      />
      <button type="submit" className="btn btn-small" disabled={busy}>
        {busy ? 'Adding…' : 'Add Service'}
      </button>
    </form>
  )
}
