// src/containers/ServicesAddCategoryForm.jsx
//
// Form for adding a service category. Calls POST /services_categories.
// Designed to sit at the bottom of the Services page in edit mode.

import { useState } from 'react'
import ImageUpload from '../widgets/ImageUpload.jsx'
import { addCategory } from '../assets/api.js'

export default function ServicesAddCategoryForm({ onSuccess }) {
  const [name, setName] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imageKey, setImageKey] = useState(0)
  const [error, setError] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) { setError('Category name is required.'); return }
    if (!imageFile) { setError('Image file is required.'); return }
    try {
      await addCategory({ name, imageFile })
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
      <h3>Add a new category</h3>
      {error && <p className="form-notice form-notice-error">{error}</p>}
      <div className="form-group">
        <label htmlFor="new-cat-name">Category name</label>
        <input
          id="new-cat-name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="form-group">
        <label>Category icon</label>
        <ImageUpload key={imageKey} onFile={setImageFile} />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn">Add Category</button>
      </div>
    </form>
  )
}
