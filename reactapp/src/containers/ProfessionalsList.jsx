// src/containers/ProfessionalsList.jsx
//
// Displays the list of professionals. In edit mode (level 2+):
//   - name is editable (EditText -> PATCH /professional/<id>/name)
//   - image is clickable to replace (EditImage -> PUT /professional/<id>/image_file)
//   - a Delete button appears per card (DeleteButton -> DELETE /professional/<id>)
//
// Parents can call refresh() via ref to reload after adding a new professional.

import {
  useEffect,
  useState,
  useImperativeHandle,
  forwardRef,
} from 'react'
import { fetchProfessionals, backendImage } from '../assets/api.js'
import EditText from './EditText.jsx'
import EditImage from './EditImage.jsx'
import DeleteButton from './DeleteButton.jsx'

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

  useImperativeHandle(ref, () => ({ refresh: load }))

  function handleNameUpdated(id, newName) {
    setItems((prev) =>
      prev.map((p) => (p.id === id ? { ...p, name: newName } : p)),
    )
  }

  function handleImageUpdated(id) {
    // Force a reload to get the new image_ext (may have changed file extension)
    load()
  }

  function handleDeleted(id) {
    setItems((prev) => prev.filter((p) => p.id !== id))
  }

  if (error) return <p className="form-notice form-notice-error">{error}</p>

  return (
    <div className="professionals-grid">
      {items.map((p) => (
        <article key={p.id} className="pro-card">
          <EditImage
            endpoint={`/professional/${p.id}/image_file`}
            src={backendImage(`professional${p.id}.${p.image_ext}`)}
            alt={`Portrait of ${p.name}`}
            onUpdated={() => handleImageUpdated(p.id)}
          />
          <h3>
            <EditText
              endpoint={`/professional/${p.id}/name`}
              field="name"
              value={p.name}
              onUpdated={(v) => handleNameUpdated(p.id, v)}
            >
              {p.name}
            </EditText>
          </h3>
          <DeleteButton
            endpoint={`/professional/${p.id}`}
            confirmMessage={`Delete professional "${p.name}"? This also removes their photo.`}
            onDeleted={() => handleDeleted(p.id)}
          />
        </article>
      ))}
    </div>
  )
})

export default ProfessionalsList
