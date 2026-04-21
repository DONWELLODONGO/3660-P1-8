import { useState } from 'react'
import ImageUpload from './ImageUpload.jsx'
import { addProfessional } from '../assets/api.js'

export default function ProfessionalsAddForm({ onSuccess }) {
  const [name, setName] = useState('')
  const [imageFile, setImageFile] = useState(null)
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
        <label htmlFor="name">Name</label>
        <input
          id="name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="form-group">
        <label>Photo</label>
        <ImageUpload onFile={setImageFile} />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn">Add Professional</button>
      </div>
    </form>
  )
}
