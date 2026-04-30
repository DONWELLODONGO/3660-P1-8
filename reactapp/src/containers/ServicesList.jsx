// src/containers/ServicesList.jsx
//
// Displays categories + services. In edit mode (level 2+):
//   - category name is editable (EditText -> PATCH /service_category/<id>/name)
//   - category image is clickable to replace (EditImage -> PUT /service_category/<id>/image_file)
//   - Delete buttons appear on categories and services
//   - ServicesAddForm appears under each category for adding services
//   - Services are draggable between categories (EXTRA CREDIT, PATCH
//     /service/<id>/categoryid)

import {
  useEffect,
  useState,
  useImperativeHandle,
  useContext,
  forwardRef,
} from 'react'
import {
  fetchServices,
  backendImage,
  updateServiceField,
} from '../assets/api.js'
import EditText from './EditText.jsx'
import EditImage from './EditImage.jsx'
import DeleteButton from './DeleteButton.jsx'
import ServicesAddForm from './ServicesAddForm.jsx'
import { EditContext } from '../contexts/EditContext.jsx'

const ServicesList = forwardRef(function ServicesList(_props, ref) {
  const [categories, setCategories] = useState([])
  const [error, setError] = useState(null)
  const [dragOverId, setDragOverId] = useState(null)
  const { editMode } = useContext(EditContext)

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

  // ---------- Handlers wired to child components ----------

  function handleCategoryNameUpdated(id, newName) {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: newName } : c)),
    )
  }

  function handleCategoryImageUpdated() {
    load() // image_ext may have changed, easiest to reload
  }

  function handleCategoryDeleted(id) {
    setCategories((prev) => prev.filter((c) => c.id !== id))
  }

  function handleServiceNameUpdated(catId, svcId, newName) {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== catId) return c
        return {
          ...c,
          services: c.services.map((s) =>
            s.id === svcId ? { ...s, servicename: newName } : s,
          ),
        }
      }),
    )
  }

  function handleServiceDeleted(catId, svcId) {
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id !== catId) return c
        return { ...c, services: c.services.filter((s) => s.id !== svcId) }
      }),
    )
  }

  function handleServiceAdded() {
    // Reload to get canonical state with new service id
    load()
  }

  // ---------- Drag and drop (EXTRA CREDIT) ----------
  // Only enabled in edit mode.

  function onDragStart(e, service, sourceCategoryId) {
    if (!editMode) return
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData(
      'application/json',
      JSON.stringify({ serviceId: service.id, sourceCategoryId }),
    )
  }

  function onDragOver(e, targetCategoryId) {
    if (!editMode) return
    e.preventDefault() // required to allow drop
    e.dataTransfer.dropEffect = 'move'
    if (dragOverId !== targetCategoryId) setDragOverId(targetCategoryId)
  }

  function onDragLeave(e, targetCategoryId) {
    if (dragOverId === targetCategoryId) setDragOverId(null)
  }

  async function onDrop(e, targetCategoryId) {
    if (!editMode) return
    e.preventDefault()
    setDragOverId(null)

    let payload
    try {
      payload = JSON.parse(e.dataTransfer.getData('application/json'))
    } catch {
      return
    }
    const { serviceId, sourceCategoryId } = payload
    if (!serviceId || sourceCategoryId === targetCategoryId) return

    // Optimistic UI update
    let movedService = null
    setCategories((prev) =>
      prev.map((c) => {
        if (c.id === sourceCategoryId) {
          const remaining = c.services.filter((s) => {
            if (s.id === serviceId) {
              movedService = { ...s, categoryid: targetCategoryId }
              return false
            }
            return true
          })
          return { ...c, services: remaining }
        }
        return c
      }),
    )
    if (movedService) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === targetCategoryId
            ? { ...c, services: [...c.services, movedService] }
            : c,
        ),
      )
    }

    // Send PATCH to backend; if it fails, reload to sync
    try {
      await updateServiceField(serviceId, 'categoryid', targetCategoryId)
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || err.message
      alert('Move failed: ' + msg)
      load()
    }
  }

  if (error) return <p className="form-notice form-notice-error">{error}</p>

  return (
    <>
      {categories.map((c) => (
        <section
          key={c.id}
          className={
            'service-category' +
            (editMode && dragOverId === c.id ? ' drop-target' : '')
          }
          onDragOver={(e) => onDragOver(e, c.id)}
          onDragLeave={(e) => onDragLeave(e, c.id)}
          onDrop={(e) => onDrop(e, c.id)}
        >
          <EditImage
            endpoint={`/service_category/${c.id}/image_file`}
            src={backendImage(`category${c.id}.${c.image_ext}`)}
            alt={c.name}
            className="category-icon"
            onUpdated={handleCategoryImageUpdated}
          />
          <h2>
            <EditText
              endpoint={`/service_category/${c.id}/name`}
              field="name"
              value={c.name}
              onUpdated={(v) => handleCategoryNameUpdated(c.id, v)}
            >
              {c.name}
            </EditText>
          </h2>

          <DeleteButton
            endpoint={`/service_category/${c.id}`}
            label="Delete category"
            confirmMessage={`Delete category "${c.name}"? This will also delete all services within it.`}
            onDeleted={() => handleCategoryDeleted(c.id)}
          />

          <ul className="service-list">
            {c.services.map((s) => (
              <li
                key={s.id}
                draggable={editMode}
                onDragStart={(e) => onDragStart(e, s, c.id)}
                className={editMode ? 'service-item editable' : 'service-item'}
              >
                <EditText
                  endpoint={`/service/${s.id}/servicename`}
                  field="servicename"
                  value={s.servicename}
                  onUpdated={(v) => handleServiceNameUpdated(c.id, s.id, v)}
                >
                  {s.servicename}
                </EditText>
                <DeleteButton
                  endpoint={`/service/${s.id}`}
                  label="×"
                  confirmMessage={`Delete service "${s.servicename}"?`}
                  onDeleted={() => handleServiceDeleted(c.id, s.id)}
                  className="btn btn-warning btn-xsmall"
                />
              </li>
            ))}
          </ul>

          {editMode && (
            <ServicesAddForm
              categoryId={c.id}
              onSuccess={handleServiceAdded}
            />
          )}
        </section>
      ))}
    </>
  )
})

export default ServicesList
