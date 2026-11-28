import React from 'react'
import { FACHADA } from './layout'
import Clube from './Clube'
import Indiano from './Indiano'
import Mexicano from './Mexicano'
import Shopping from './Shopping'

const PREDIOS = { mexicano: Mexicano, indiano: Indiano, shopping: Shopping, clube: Clube }

// Posiciona a construção no seu lado da praça; a frente local aponta para o centro
export default function Fachada({ fachada, placa }) {
  const { distancia } = FACHADA
  const Predio = PREDIOS[fachada.id]
  return (
    <group
      position={[fachada.eixo[0] * distancia, 0, fachada.eixo[1] * distancia]}
      rotation={[0, fachada.giro, 0]}
    >
      <Predio fachada={fachada} placa={placa} />
    </group>
  )
}
