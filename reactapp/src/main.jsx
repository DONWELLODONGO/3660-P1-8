import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './contexts/AuthContext.jsx'
import { EditProvider } from './contexts/EditContext.jsx'
import './assets/index.css'

const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <EditProvider>
        <BrowserRouter basename={basename}>
          <App />
        </BrowserRouter>
      </EditProvider>
    </AuthProvider>
  </React.StrictMode>,
)
