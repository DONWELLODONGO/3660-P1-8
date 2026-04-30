// src/containers/EditText.jsx
//
// Displays text. For level 2+ users in edit mode (or `always`), shows an
// edit button that turns the text into an input. When the input loses
// focus, sends a PATCH request to update the backend. On success, shows
// the new value. On failure, alerts and reverts.
//
// Props:
//   endpoint     - PATCH URL path, e.g. "/professional/3/name" or
//                  "/user/5/firstname"
//   field        - form field name for the request body (e.g. "name",
//                  "firstname", "value"). Also used as placeholder text.
//   value        - current value (displayed when not editing)
//   onUpdated    - optional callback (newValue) => void after a successful
//                  PATCH (parent usually reloads or updates local state).
//   always       - if true, ignores editMode and always shows the editor.
//                  Used on the Profile page where there is no edit-mode toggle.
//   type         - "text" (default). Future-proof for password etc.
//   children     - display contents when not editing; if omitted, value is used.

import { useContext, useState, useRef, useEffect } from 'react'
import axios from 'axios'
import { apiURL } from '../assets/api.js'
import { getToken } from '../assets/auth.js'
import { EditContext } from '../contexts/EditContext.jsx'

export default function EditText({
  endpoint,
  field,
  value,
  onUpdated,
  always = false,
  type = 'text',
  children,
}) {
  const { editMode } = useContext(EditContext)
  const active = always || editMode

  const [editing, setEditing] = useState(false)
  const [localValue, setLocalValue] = useState(value ?? '')
  const [saving, setSaving] = useState(false)
  const inputRef = useRef(null)

  // Re-sync when value prop changes (e.g. after parent reloads)
  useEffect(() => {
    setLocalValue(value ?? '')
  }, [value])

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select && inputRef.current.select()
    }
  }, [editing])

  // If edit mode turns off while editing, cancel editing
  useEffect(() => {
    if (!active && editing) setEditing(false)
  }, [active, editing])

  async function save() {
    const newValue = (localValue ?? '').toString()
    // No-op if unchanged
    if (newValue === (value ?? '').toString()) {
      setEditing(false)
      return
    }
    setSaving(true)
    try {
      const fd = new FormData()
      // Most PATCH endpoints accept either the field name or "value" — we
      // send BOTH so the backend can pick whichever it expects.
      fd.append(field, newValue)
      fd.append('value', newValue)

      await axios.patch(`${apiURL}${endpoint}`, fd, {
        headers: {
          Authorization: 'Bearer ' + (getToken() || ''),
        },
      })
      setEditing(false)
      if (onUpdated) onUpdated(newValue)
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || err.message
      alert('Update failed: ' + msg)
      setLocalValue(value ?? '')
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault()
      e.target.blur() // blur triggers save
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setLocalValue(value ?? '')
      setEditing(false)
    }
  }

  // Not active: just show the text
  if (!active) {
    return <>{children ?? value}</>
  }

  // Active but not editing: show text + pencil button
  if (!editing) {
    return (
      <span className="edit-text">
        <span className="edit-text-value">{children ?? value}</span>
        <button
          type="button"
          className="edit-btn"
          title="Edit"
          onClick={() => setEditing(true)}
        >
          ✎
        </button>
      </span>
    )
  }

  // Editing: input with blur-to-save behavior
  return (
    <span className="edit-text editing">
      <input
        ref={inputRef}
        type={type}
        className={'edit-text-input' + (saving ? ' saving' : '')}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={save}
        onKeyDown={handleKeyDown}
        disabled={saving}
      />
    </span>
  )
}
