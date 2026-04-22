// src/pages/Profile.jsx
// Allows the currently logged-in user to edit their own profile + password.

import EditProfile from '../containers/EditProfile.jsx'

export default function Profile() {
  return (
    <>
      <h1>My Profile</h1>
      <p className="lead">
        Update your personal information below. Click a field to edit it.
      </p>
      <EditProfile />
    </>
  )
}
