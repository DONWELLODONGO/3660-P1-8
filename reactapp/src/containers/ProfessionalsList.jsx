import { useEffect, useState, useImperativeHandle, forwardRef } from 'react'
import { fetchProfessionals, backendImage } from '../assets/api.js'

const ProfessionalsList = forwardRef(function ProfessionalsList(_props, ref) {
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)

  async function load() {
    try {
      const data = await fetchProfessionals()
      setItems(data)
      setError(null)
    } catch (err) {
      setError('Could not load professionals.')
    }
  }

  useEffect(() => { load() }, [])

  // Expose a refresh() method to parent pages (for "refresh without full page reload")
  useImperativeHandle(ref, () => ({ refresh: load }))

  if (error) return <p className="form-notice form-notice-error">{error}</p>

  return (
    <div className="professionals-grid">
      {items.map((p) => (
        <article key={p.id} className="pro-card">
          <img
            src={backendImage(`professional${p.id}.${p.image_ext}`)}
            alt={`Portrait of ${p.name}`}
          />
          <h3>{p.name}</h3>
        </article>
      ))}
    </div>
  )
})

export default ProfessionalsList
