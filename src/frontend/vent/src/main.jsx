import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import Vent from './Vent.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Vent />
  </StrictMode>,
)
