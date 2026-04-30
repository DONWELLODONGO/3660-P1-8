// src/contexts/EditContext.jsx
// Shared "edit mode" state for level 2+ users.
// When editMode is on, Professionals/Services pages show edit controls.

import { createContext, useState } from 'react'

export const EditContext = createContext(null)

export function EditProvider({ children }) {
  const [editMode, setEditMode] = useState(false)

  function toggleEditMode() {
    setEditMode((m) => !m)
  }

  const value = { editMode, toggleEditMode, setEditMode }

  return <EditContext.Provider value={value}>{children}</EditContext.Provider>
}
