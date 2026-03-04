import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Registrar service worker PWA
import { registerSW } from 'virtual:pwa-register'

registerSW({
  onNeedRefresh() {
    // Nueva versión disponible — mostrar aviso al usuario
    if (confirm('Nueva versión de OcularKids disponible. ¿Actualizar ahora?')) {
      window.location.reload();
    }
  },
  onOfflineReady() {
    console.log('OcularKids está lista para funcionar offline 📱');
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
