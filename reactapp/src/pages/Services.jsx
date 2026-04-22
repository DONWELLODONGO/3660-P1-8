// src/pages/Services.jsx
// Displays the list. In edit mode (level 2+), also shows the add-category form.

import { useContext, useRef } from 'react'
import ServicesList from '../containers/ServicesList.jsx'
import ServicesAddCategoryForm from '../containers/ServicesAddCategoryForm.jsx'
import { EditContext } from '../contexts/EditContext.jsx'

export default function Services() {
  const { editMode } = useContext(EditContext)
  const listRef = useRef(null)

  function handleAdded() {
    listRef.current && listRef.current.refresh()
  }

  return (
    <>
      <h1>Our Services</h1>
      <p className="lead">
        From first assessment to full deployment, TechSales Pro offers
        end-to-end technology sales and consulting services.
      </p>
      <ServicesList ref={listRef} />
      {editMode && <ServicesAddCategoryForm onSuccess={handleAdded} />}
    </>
  )
}
