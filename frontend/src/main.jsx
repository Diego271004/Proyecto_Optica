import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './utils/ajustesVisuales' // aplica modo oscuro y texto grande antes del primer render
import App from './App.jsx'
import { NotificacionesProvider } from './components/NotificacionesProvider.jsx'
import AvisoConexion from './components/AvisoConexion.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <NotificacionesProvider>
      <App />
      <AvisoConexion />
    </NotificacionesProvider>
  </StrictMode>,
)
