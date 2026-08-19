import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { AuthProvider } from './auth/AuthProvider'
import { AuthGate } from './auth/AuthGate'
import { ToastHost } from './components/ui/ToastHost'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><AuthProvider><ToastHost/><AuthGate><App /></AuthGate></AuthProvider></React.StrictMode>,
)
