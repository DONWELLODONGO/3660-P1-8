// src/pages/Professionals.jsx
// Displays the list. In edit mode (level 2+), also shows the add-form.

import { useContext, useRef } from 'react'
import ProfessionalsList from '../containers/ProfessionalsList.jsx'
import ProfessionalsAddForm from '../containers/ProfessionalsAddForm.jsx'
import { EditContext } from '../contexts/EditContext.jsx'

export default function Professionals() {
  const { editMode } = useContext(EditContext)
  const listRef = useRef(null)

  function handleAdded() {
    listRef.current && listRef.current.refresh()
  }

  return (
    <>
      <h1>Our Professionals</h1>
      <p className="lead">
        Meet the experts driving TechSales Pro. Every member of our team
        brings years of experience in technology strategy, enterprise sales,
        and customer success.
      </p>
      <ProfessionalsList ref={listRef} />
      {editMode && <ProfessionalsAddForm onSuccess={handleAdded} />}
    </>
  )
}
