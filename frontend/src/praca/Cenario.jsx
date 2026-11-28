import React from 'react'
import { BANCO, BANCOS, MESAS, POSTES } from './layout'
import Arvores from './Arvores'
import MaterialDoGramado from './Gramado'
import { useTexturaRepetida } from './texturas'
import Fonte from './Fonte'

// Calçamento do anel: o diâmetro de 8,4 m recebe uma repetição a cada 2 m
function CalcamentoDoAnel() {
  const textura = useTexturaRepetida('anel', 4.2)
  return <meshStandardMaterial {...textura} metalness={0} roughness={1} />
}

function Piso() {
  // Paralelepípedos: o piso de 40 m recebe uma repetição a cada 2,5 m
  const calcamento = useTexturaRepetida('chao', 16)
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial {...calcamento} metalness={0} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <MaterialDoGramado tamanho={160} />
      </mesh>
      {/* Anel de pedra em volta da fonte */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <ringGeometry args={[3.3, 4.2, 24]} />
        <CalcamentoDoAnel />
      </mesh>
    </>
  )
}

function Poste({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.26, 0.36, 8]} />
        <meshStandardMaterial color="#2c3a33" flatShading />
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.09, 3.2, 6]} />
        <meshStandardMaterial color="#2c3a33" flatShading />
      </mesh>
      <mesh position={[0, 3.55, 0]}>
        <dodecahedronGeometry args={[0.28]} />
        <meshStandardMaterial color="#fff0c2" emissive="#ffc861" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0, 3.88, 0]}>
        <coneGeometry args={[0.36, 0.24, 6]} />
        <meshStandardMaterial color="#2c3a33" flatShading />
      </mesh>
      <pointLight position={[0, 3.4, 0]} color="#ffc978" intensity={9} distance={10} />
    </group>
  )
}

function Mesa({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.7, 0.7, 0.08, 10]} />
        <meshStandardMaterial color="#8a5a37" flatShading />
      </mesh>
      <mesh position={[0, 0.39, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.14, 0.76, 6]} />
        <meshStandardMaterial color="#3b3f3a" flatShading />
      </mesh>
      {[0, 1, 2].map((i) => {
        const angulo = (i * Math.PI * 2) / 3
        return (
          <mesh
            key={i}
            position={[Math.cos(angulo) * 0.95, 0.25, Math.sin(angulo) * 0.95]}
            castShadow
          >
            <cylinderGeometry args={[0.24, 0.2, 0.5, 8]} />
            <meshStandardMaterial color="#c8643c" flatShading />
          </mesh>
        )
      })}
    </group>
  )
}

function Banco({ x, z }) {
  const encosto = x < 0 ? 0.32 : -0.32
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[BANCO.largura, 0.14, BANCO.comprimento]} />
        <meshStandardMaterial color="#8a5a37" flatShading />
      </mesh>
      <mesh position={[encosto, 0.86, 0]} castShadow>
        <boxGeometry args={[0.12, 0.5, BANCO.comprimento]} />
        <meshStandardMaterial color="#8a5a37" flatShading />
      </mesh>
      {[-0.95, 0.95].map((dz) => (
        <mesh key={dz} position={[0, 0.21, dz]} castShadow>
          <boxGeometry args={[BANCO.largura - 0.1, 0.42, 0.14]} />
          <meshStandardMaterial color="#2c3a33" flatShading />
        </mesh>
      ))}
    </group>
  )
}

export default function Cenario() {
  return (
    <>
      <Piso />
      <Fonte />
      <Arvores />
      {POSTES.map(([x, z]) => (
        <Poste key={x + ',' + z} x={x} z={z} />
      ))}
      {MESAS.map(([x, z]) => (
        <Mesa key={x + ',' + z} x={x} z={z} />
      ))}
      {BANCOS.map(([x, z]) => (
        <Banco key={x} x={x} z={z} />
      ))}
    </>
  )
}
