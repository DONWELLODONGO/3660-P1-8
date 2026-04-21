import { useEffect, useState, useImperativeHandle, forwardRef } from 'react'
import { fetchServices, backendImage, addService } from '../assets/api.js'

const ServicesList = forwardRef(function ServicesList({ showAddForm = false, onError }, ref) {
  const [categories, setCategories] = useState([])
  const [error, setError] = useState(null)
  const [drafts, setDrafts] = useState({}) // per-category text input state

  async function load() {
    try {
      const data = await fetchServices()
      setCategories(data)
      setError(null)
    } catch (err) {
      setError('Could not load services.')
    }
  }

  useEffect(() => { load() }, [])

  useImperativeHandle(ref, () => ({ refresh: load }))

  async function submitService(e, categoryId) {
    e.preventDefault()
    const servicename = (drafts[categoryId] || '').trim()
    if (!servicename) {
      alert('Service name is required.')
      return
    }
    try {
      await addService({ categoryid: categoryId, servicename })
      setDrafts({ ...drafts, [categoryId]: '' })
      load()
    } catch (err) {
      const msg = err.response?.data?.message || err.message
      alert(msg)
      onError && onError(msg)
    }
  }

  if (error) return <p className="form-notice form-notice-error">{error}</p>

  return (
    <>
      {categories.map((c) => (
        <section key={c.id} className="service-category">
          <img
            src={backendImage(`category${c.id}.${c.image_ext}`)}
            alt={c.name}
            className="category-icon"
          />
          <h2>{c.name}</h2>
          <ul className="service-list">
            {c.services.map((s) => (
              <li key={s.id}>{s.servicename}</li>
            ))}
          </ul>
          {showAddForm && (
            <form onSubmit={(e) => submitService(e, c.id)} className="inline-form">
              <input
                type="text"
                placeholder="New service name"
                value={drafts[c.id] || ''}
                onChange={(e) => setDrafts({ ...drafts, [c.id]: e.target.value })}
                required
              />
              <button type="submit" className="btn btn-small">Add Service</button>
            </form>
          )}
        </section>
      ))}
    </>
  )
})

export default ServicesList
