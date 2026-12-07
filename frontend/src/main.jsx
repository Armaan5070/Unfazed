import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {BrowserRouter} from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/authContext.jsx'
import { ToastProvider } from './context/toastContext.jsx'
import { ClientAuthProvider } from './context/clientAuthContext.jsx'

createRoot(document.getElementById('root')).render(
  <ClientAuthProvider>
  <AuthProvider>
  <BrowserRouter>
  <StrictMode>
    <ToastProvider>
    <App />
    </ToastProvider>
  </StrictMode>
   </BrowserRouter>
    </AuthProvider>
   </ClientAuthProvider>
)
