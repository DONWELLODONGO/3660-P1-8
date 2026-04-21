import { useState } from 'react'
import { addService } from '../assets/api.js'

// A standalone form variant (useful if used outside ServicesList).
// ServicesList also has per-category inline add forms.
export default function ServicesAddForm({ categories = [], onSuccess }) {
  const [categoryid, setCategoryid] = useState(categories[0]?.id || '')
  const [servicename, setServicename] = useState('')
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!servicename.trim()) { setError('Service name is required.'); return }
    if (!categoryid) { setError('Please pick a category.'); return }
    try {
      await addService({ categoryid, servicename })
      setServicename('')
      onSuccess && onSuccess()
    } catch (err) {
      const msg = err.response?.data?.message || err.message
      setError(msg)
      alert(msg)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="contact-form">
      {error && <p className="form-notice form-notice-error">{error}</p>}
      <div className="form-group">
        <label htmlFor="svc-cat">Category</label>
        <select
          id="svc-cat"
          value={categoryid}
          onChange={(e) => setCategoryid(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label htmlFor="svc-name">Service name</label>
        <input
          id="svc-name"
          name="servicename"
          value={servicename}
          onChange={(e) => setServicename(e.target.value)}
          required
        />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn">Add Service</button>
      </div>
    </form>
  )
}
