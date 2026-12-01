import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from '@/shared/contexts/AuthContext.jsx'
import '@/shared/styles/styles.css'
import '@/shared/styles/ux.css'
import '@/shared/styles/perfil.css'
import '@/shared/styles/legal.css'
import { limpiarDatosDemo } from '@/shared/services/limpiarDatosDemo.js'

limpiarDatosDemo() // quita los datos de ejemplo guardados por versiones anteriores (una sola vez)

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
)