import { useState } from 'react'
import ImageUpload from './ImageUpload.jsx'
import { addCategory } from '../assets/api.js'

export default function ServicesAddCategoryForm({ onSuccess }) {
  const [name, setName] = useState('')
  const [imageFile, setImageFile] = useState(null)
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
        <label htmlFor="catname">Category name</label>
        <input
          id="catname"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="form-group">
        <label>Category icon</label>
        <ImageUpload onFile={setImageFile} />
      </div>
      <div className="form-actions">
        <button type="submit" className="btn">Add Category</button>
      </div>
    </form>
  )
}
