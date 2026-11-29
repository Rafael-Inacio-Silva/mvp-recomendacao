import React, { Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/merriweather/600.css'
import '@fontsource-variable/montserrat'
import './style.css'

// A praça carrega à parte, para a primeira tela aparecer antes do Three.js
const Praca = lazy(() => import('./praca/Praca'))

createRoot(document.getElementById('root')).render(
  <Suspense
    fallback={
      <p role="status" className="largura">
        Abrindo a praça…
      </p>
    }
  >
    <Praca />
  </Suspense>,
)
