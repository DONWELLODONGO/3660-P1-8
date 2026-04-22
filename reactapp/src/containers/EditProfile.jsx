// src/containers/EditProfile.jsx
//
// Combined "edit a user's profile" component.
//
// Used in two places:
//   - Profile page:    current user edits their own profile
//     (uses AuthContext for user data, `always` edit mode on EditText,
//      requires old password on EditPassword)
//   - AdminUsers page: a level 3+ user edits someone else's profile
//     (user passed in via props; old password NOT required in EditPassword)
//
// Props:
//   user      - { id, firstname, lastname, username, level } of the user
//               being edited. If omitted, uses the logged-in user from
//               AuthContext (i.e. self-edit on Profile page).
//   isSelf    - if true, this is the current user editing themselves;
//               EditText uses AuthContext.updateField so the nav greeting
//               updates immediately. Default: true when `user` prop is not
//               passed (i.e. self-edit on Profile page).

import { useContext } from 'react'
import EditText from './EditText.jsx'
import EditPassword from './EditPassword.jsx'
import { AuthContext } from '../contexts/AuthContext.jsx'

export default function EditProfile({ user, isSelf: isSelfProp }) {
  const auth = useContext(AuthContext)

  // If no user prop passed, assume we're editing the logged-in user.
  const effectiveUser = user || {
    id: auth.id,
    firstname: auth.firstname,
    lastname: auth.lastname,
    username: auth.username,
    level: auth.level,
  }
  const isSelf = isSelfProp !== undefined ? isSelfProp : !user

  // If the admin user (level 3+) is editing another user, oldpassword is NOT required
  // If the user is editing themselves, oldpassword IS required -- UNLESS they are level 3+
  const requireOld = isSelf ? (auth.level || 0) < 3 : false

  function handleFieldUpdated(field, value) {
    // If the user is editing THEMSELVES, also update AuthContext/localStorage
    // so nav greeting / session refresh.
    if (isSelf) {
      auth.updateField(field, value)
    }
  }

  return (
    <div className="edit-profile">
      <div className="edit-profile-row">
        <label>First name:</label>
        <EditText
          endpoint={`/user/${effectiveUser.id}/firstname`}
          field="firstname"
          value={effectiveUser.firstname}
          always={true}
          onUpdated={(v) => handleFieldUpdated('firstname', v)}
        >
          {effectiveUser.firstname}
        </EditText>
      </div>

      <div className="edit-profile-row">
        <label>Last name:</label>
        <EditText
          endpoint={`/user/${effectiveUser.id}/lastname`}
          field="lastname"
          value={effectiveUser.lastname}
          always={true}
          onUpdated={(v) => handleFieldUpdated('lastname', v)}
        >
          {effectiveUser.lastname}
        </EditText>
      </div>

      <div className="edit-profile-row">
        <label>Username:</label>
        <EditText
          endpoint={`/user/${effectiveUser.id}/username`}
          field="username"
          value={effectiveUser.username}
          always={true}
          onUpdated={(v) => handleFieldUpdated('username', v)}
        >
          {effectiveUser.username}
        </EditText>
      </div>

      <EditPassword userId={effectiveUser.id} requireOld={requireOld} />
    </div>
  )
}
