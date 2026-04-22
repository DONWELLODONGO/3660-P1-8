// src/containers/EditImage.jsx
//
// Displays an image. For level 2+ users in edit mode, the image becomes
// clickable - clicking simulates a file input click, lets them pick a new
// file, and sends a PUT request to replace the image. On success, displays
// the new image (with cache-busting query param).
//
// Props:
//   endpoint   - PUT URL path, e.g. "/professional/3/image_file"
//   src        - current image URL (shown when not editing)
//   alt        - alt text
//   className  - optional className to apply to the <img>
//   onUpdated  - callback after successful PUT (parent usually reloads)

import { useContext, useRef, useState } from 'react'
import axios from 'axios'
import { apiURL } from '../assets/api.js'
import { getToken } from '../assets/auth.js'
import { EditContext } from '../contexts/EditContext.jsx'

export default function EditImage({
  endpoint,
  src,
  alt = '',
  className = '',
  onUpdated,
}) {
  const { editMode } = useContext(EditContext)
  const inputRef = useRef(null)
  const [previewSrc, setPreviewSrc] = useState(null)
  const [saving, setSaving] = useState(false)

  const displaySrc = previewSrc || src

  function openPicker() {
    if (inputRef.current) inputRef.current.click()
  }

  async function handleFile(e) {
    const file = e.target.files && e.target.files[0]
    if (!file) return

    setSaving(true)
    try {
      const fd = new FormData()
      fd.append('image_file', file)

      await axios.put(`${apiURL}${endpoint}`, fd, {
        headers: {
          Authorization: 'Bearer ' + (getToken() || ''),
        },
      })

      // Show the new image immediately via local preview
      const reader = new FileReader()
      reader.onload = (ev) => setPreviewSrc(ev.target.result)
      reader.readAsDataURL(file)

      if (onUpdated) onUpdated()
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data || err.message
      alert('Image update failed: ' + msg)
    } finally {
      setSaving(false)
      // Reset input so picking the same file again still fires onChange
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  if (!editMode) {
    return <img src={displaySrc} alt={alt} className={className} />
  }

  return (
    <span className="edit-image">
      <img
        src={displaySrc}
        alt={alt}
        className={className + ' edit-image-clickable' + (saving ? ' saving' : '')}
        onClick={openPicker}
        title="Click to replace image"
      />
      <input
        ref={inputRef}
        type="file"
        accept=".png,.gif,.jpg,.jpeg,image/png,image/gif,image/jpeg"
        style={{ display: 'none' }}
        onChange={handleFile}
      />
    </span>
  )
}
