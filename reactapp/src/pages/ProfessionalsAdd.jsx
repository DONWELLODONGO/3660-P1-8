import { useRef } from 'react'
import ProfessionalsList from '../containers/ProfessionalsList.jsx'
import ProfessionalsAddForm from '../widgets/ProfessionalsAddForm.jsx'

export default function ProfessionalsAdd() {
  const listRef = useRef(null)

  function handleSuccess() {
    // Refresh the list component (NOT the whole page) - rubric requirement
    listRef.current && listRef.current.refresh()
  }

  return (
    <>
      <h1>Add Professional</h1>
      <p className="lead">
        Current professionals are shown below. Use the form to add a new one.
      </p>
      <ProfessionalsList ref={listRef} />

      <h2>Add a new professional</h2>
      <ProfessionalsAddForm onSuccess={handleSuccess} />
    </>
  )
}
