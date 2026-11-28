import React, { useEffect, useMemo } from 'react'
import { RingGeometry, Vector2 } from 'three'
import { BANCOS, FONTE, MESAS, POSTES } from './layout'
import Banco from './Banco'
import Arvores from './Arvores'
import MaterialDoGramado from './Gramado'
import { useTexturaRepetida } from './texturas'
import Fonte from './Fonte'

// Anel em mosaico: a faixa dá cinco voltas inteiras em volta da fonte
const ANEL = { dentro: FONTE.raio, fora: 4.15, meioFio: 4.28, faixas: 5, divisoes: 160 }
const MEIO_FIO = [
  [ANEL.meioFio, 0],
  [ANEL.meioFio, 0.025],
  [ANEL.meioFio - 0.015, 0.04],
  [ANEL.fora + 0.015, 0.04],
  [ANEL.fora, 0.025],
  [ANEL.fora, 0],
].map(([r, y]) => new Vector2(r, y))

// A imagem acompanha a curva: o comprimento segue o ângulo e a largura segue o raio
function criarAnel() {
  const geometria = new RingGeometry(ANEL.dentro, ANEL.fora, ANEL.divisoes, 1)
  const uv = geometria.getAttribute('uv')
  for (let raio = 0; raio <= 1; raio++) {
    for (let i = 0; i <= ANEL.divisoes; i++) {
      uv.setXY(raio * (ANEL.divisoes + 1) + i, (i / ANEL.divisoes) * ANEL.faixas, raio)
    }
  }
  return geometria
}

function AnelDaFonte() {
  const mosaico = useTexturaRepetida('anel', 1)
  const pedra = useTexturaRepetida('pedra', 1)
  const anel = useMemo(criarAnel, [])
  useEffect(() => () => anel.dispose(), [anel])
  return (
    <>
      <mesh geometry={anel} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <meshStandardMaterial {...mosaico} metalness={0} roughness={0.95} />
      </mesh>
      <mesh receiveShadow>
        <latheGeometry args={[MEIO_FIO, 96]} />
        <meshStandardMaterial {...pedra} metalness={0} roughness={0.9} />
      </mesh>
    </>
  )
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
      <AnelDaFonte />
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
