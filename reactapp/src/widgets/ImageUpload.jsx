import { useRef, useState } from 'react'

// Hides the native <input type="file">, shows a styled button that
// simulates a click on it, and displays a preview of the selected image.
export default function ImageUpload({ name = 'image_file', onFile }) {
  const inputRef = useRef(null)
  const [preview, setPreview] = useState(null)
  const [fileName, setFileName] = useState('')

  function handleChange(e) {
    const file = e.target.files && e.target.files[0]
    if (!file) {
      setPreview(null)
      setFileName('')
      onFile && onFile(null)
      return
    }
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (ev) => setPreview(ev.target.result)
    reader.readAsDataURL(file)
    onFile && onFile(file)
  }

  return (
    <div className="image-upload">
      <input
        ref={inputRef}
        type="file"
        name={name}
        accept=".png,.gif,.jpg,.jpeg,image/png,image/gif,image/jpeg"
        onChange={handleChange}
        style={{ display: 'none' }}
      />
      <button
        type="button"
        className="btn"
        onClick={() => inputRef.current && inputRef.current.click()}
      >
        Choose image
      </button>
      {fileName && <span className="image-upload-filename"> {fileName}</span>}
      {preview && (
        <div className="image-upload-preview">
          <img src={preview} alt="Preview" />
        </div>
      )}
    </div>
  )
}
