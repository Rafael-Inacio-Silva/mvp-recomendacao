import React from 'react'
import { useTexturaRepetida } from './texturas'

// Lado, em metros, coberto por uma repetição da textura
const LADO = 2

// Material do gramado para uma superfície quadrada com o lado informado
export default function MaterialDoGramado({ tamanho }) {
  const textura = useTexturaRepetida('gramado', tamanho / LADO)
  return <meshStandardMaterial {...textura} metalness={0} roughness={1} />
}
