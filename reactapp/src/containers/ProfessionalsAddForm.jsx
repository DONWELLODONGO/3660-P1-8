// src/containers/ProfessionalsAddForm.jsx
//
// Form for adding a professional. Calls POST /professionals.
// Designed to sit at the bottom of the Professionals page in edit mode.

import { useState } from 'react'
import ImageUpload from '../widgets/ImageUpload.jsx'
import { addProfessional } from '../assets/api.js'

export default function ProfessionalsAddForm({ onSuccess }) {
  const [name, setName] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imageKey, setImageKey] = useState(0) // used to reset ImageUpload after submit
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) { setError('Name is required.'); return }
    if (!imageFile) { setError('Image file is required.'); return }
    try {
      await addProfessional({ name, imageFile })
      setName('')
      setImageFile(null)
      setImageKey((k) => k + 1)
      onSuccess && onSuccess()
    } catch (err) {
      const msg = err.response?.data?.message || err.message
      setError(msg)
      alert(msg)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="contact-form">
      <h3>Add a new professional</h3>
      {error && <p className="form-notice form-notice-error">{error}</p>}
      <div className="form-group">
        <label htmlFor="new-pro-name">Name</label>
        <input
          id="new-pro-name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="form-group">
        <label>Photo</label>
        <ImageUpload key={imageKey} onFile={setImageFile} />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn">Add Professional</button>
      </div>
    </form>
  )
}
