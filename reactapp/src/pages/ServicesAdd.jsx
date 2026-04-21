import { useRef } from 'react'
import ServicesList from '../containers/ServicesList.jsx'
import ServicesAddCategoryForm from '../widgets/ServicesAddCategoryForm.jsx'

export default function ServicesAdd() {
  const listRef = useRef(null)

  function handleSuccess() {
    listRef.current && listRef.current.refresh()
  }

  return (
    <>
      <h1>Add Service / Category</h1>
      <p className="lead">
        Existing categories and services are shown below, with an "Add Service"
        form under each category. Use the form at the bottom to add a new category.
      </p>

      <ServicesList ref={listRef} showAddForm={true} />

      <h2>Add a new category</h2>
      <ServicesAddCategoryForm onSuccess={handleSuccess} />
    </>
  )
}
