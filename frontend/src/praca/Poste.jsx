import React, { useEffect, useMemo } from 'react'
import { DoubleSide, Quaternion, Vector3 } from 'three'
import { FERRO } from './ferro'
import { PERFIL } from './postePerfil'
import { tornear } from './torno'

// Lanterna de seis lados apoiada no topo da coluna
const LANTERNA = { base: 3.32, topo: 3.7, raioBase: 0.13, raioTopo: 0.23 }
const ALTURA = LANTERNA.topo - LANTERNA.base
const MEIO = LANTERNA.base + ALTURA / 2

// As seis quinas de ferro, que ligam os cantos de baixo aos de cima
const QUINAS = Array.from({ length: 6 }, (_, i) => {
  const angulo = (i / 6) * Math.PI * 2
  const canto = (raio, y) => new Vector3(Math.sin(angulo) * raio, y, Math.cos(angulo) * raio)
  const baixo = canto(LANTERNA.raioBase, LANTERNA.base)
  const cima = canto(LANTERNA.raioTopo, LANTERNA.topo)
  const sentido = cima.clone().sub(baixo)
  return {
    posicao: baixo.clone().add(cima).multiplyScalar(0.5),
    comprimento: sentido.length(),
    giro: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), sentido.normalize()),
  }
})

function Ferro({ children, ...props }) {
  return (
    <mesh castShadow {...props}>
      {children}
      <meshStandardMaterial {...FERRO} />
    </mesh>
  )
}

export default function Poste({ x, z }) {
  const coluna = useMemo(() => tornear(PERFIL, 20, 1), [])
  useEffect(() => () => coluna.dispose(), [coluna])
  return (
    <group position={[x, 0, z]}>
      <Ferro geometry={coluna} />
      <Ferro position={[0, LANTERNA.base, 0]}>
        <cylinderGeometry args={[LANTERNA.raioBase + 0.02, 0.1, 0.05, 6]} />
      </Ferro>
      {/* Vidro e lâmpada */}
      <mesh position={[0, MEIO, 0]}>
        <cylinderGeometry args={[LANTERNA.raioTopo, LANTERNA.raioBase, ALTURA, 6, 1, true]} />
        <meshStandardMaterial
          color="#fff1c9"
          emissive="#ffc861"
          emissiveIntensity={0.45}
          transparent
          opacity={0.5}
          roughness={0.15}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <mesh position={[0, MEIO - 0.02, 0]} scale={[1, 1.4, 1]}>
        <sphereGeometry args={[0.065, 12, 10]} />
        <meshStandardMaterial color="#fff6d8" emissive="#ffd27a" emissiveIntensity={2.2} />
      </mesh>
      {QUINAS.map(({ posicao, comprimento, giro }, i) => (
        <Ferro key={i} position={posicao} quaternion={giro}>
          <cylinderGeometry args={[0.014, 0.014, comprimento, 6]} />
        </Ferro>
      ))}
      {/* Chapéu em duas partes e pingente */}
      <Ferro position={[0, LANTERNA.topo + 0.02, 0]}>
        <cylinderGeometry args={[0.29, 0.28, 0.04, 6]} />
      </Ferro>
      <Ferro position={[0, LANTERNA.topo + 0.12, 0]}>
        <cylinderGeometry args={[0.07, 0.26, 0.17, 6]} />
      </Ferro>
      <Ferro position={[0, LANTERNA.topo + 0.25, 0]}>
        <sphereGeometry args={[0.05, 10, 8]} />
      </Ferro>
      <Ferro position={[0, LANTERNA.topo + 0.33, 0]}>
        <coneGeometry args={[0.022, 0.1, 8]} />
      </Ferro>
      <pointLight position={[0, 3.4, 0]} color="#ffc978" intensity={9} distance={10} />
    </group>
  )
}
