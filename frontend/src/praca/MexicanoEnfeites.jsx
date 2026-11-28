import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, DoubleSide, Object3D } from 'three'
import { FERRO } from './ferro'
import { useTextura } from './textura'

const sorteio = (n) => {
  const valor = Math.sin(n * 53.77) * 43758.5453
  return valor - Math.floor(valor)
}

const BARRO = '#b5552e'
const CORES_DE_FESTA = ['#e63b6f', '#1f9e89', '#f6b21a', '#2c5fb8', '#8a3fa8', '#ef6c1f']

export function Vaso({ posicao, escala = 1 }) {
  return (
    <group position={posicao} scale={escala}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.15, 0.4, 20]} />
        <meshStandardMaterial color={BARRO} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.23, 0.03, 8, 24]} />
        <meshStandardMaterial color="#c9673c" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.205, 0.175, 0.09, 20, 1, true]} />
        <meshStandardMaterial color="#1f4f9a" roughness={0.4} />
      </mesh>
    </group>
  )
}

function Haste({ posicao, raio, altura, giro = 0 }) {
  return (
    <mesh position={posicao} rotation={[0, 0, giro]} castShadow>
      <capsuleGeometry args={[raio, altura, 4, 10]} />
      <meshStandardMaterial color="#3f7a33" roughness={0.8} flatShading />
    </mesh>
  )
}

export function Cacto({ posicao, escala = 1 }) {
  return (
    <group position={posicao} scale={escala}>
      <Vaso posicao={[0, 0, 0]} />
      <Haste posicao={[0, 0.92, 0]} raio={0.11} altura={0.85} />
      {[
        [-1, 0.86],
        [1, 1.02],
      ].map(([lado, y]) => (
        <group key={lado}>
          <Haste posicao={[lado * 0.15, y, 0]} raio={0.065} altura={0.14} giro={Math.PI / 2} />
          <Haste posicao={[lado * 0.24, y + 0.18, 0]} raio={0.065} altura={0.28} />
        </group>
      ))}
    </group>
  )
}

// Vaso de flores no peitoril
export function Floreira({ posicao }) {
  return (
    <group position={posicao}>
      <Vaso posicao={[0, 0, 0]} escala={0.55} />
      {Array.from({ length: 14 }, (_, i) => (
        <mesh
          key={i}
          position={[
            (sorteio(i) - 0.5) * 0.3,
            0.27 + sorteio(i + 0.3) * 0.16,
            (sorteio(i + 0.6) - 0.5) * 0.18,
          ]}
        >
          <icosahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial color={i % 3 ? '#d7263d' : '#3f7a33'} flatShading />
        </mesh>
      ))}
    </group>
  )
}

// Réstia de pimentas penduradas
export function Pimentas({ posicao }) {
  const malha = useRef(null)
  const quantas = 46
  useLayoutEffect(() => {
    const apoio = new Object3D()
    const cor = new Color()
    for (let i = 0; i < quantas; i++) {
      const descida = (i / quantas) * 0.95
      const angulo = i * 2.4
      const abre = 0.07 + sorteio(i) * 0.05
      apoio.position.set(Math.cos(angulo) * abre, -descida, Math.sin(angulo) * abre)
      apoio.rotation.set(Math.PI + Math.sin(angulo) * 0.7, 0, -Math.cos(angulo) * 0.7)
      apoio.scale.setScalar(0.8 + sorteio(i + 0.4) * 0.45)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, apoio.matrix)
      malha.current.setColorAt(i, cor.set(sorteio(i + 0.8) < 0.8 ? '#c21d14' : '#e0561b'))
    }
    malha.current.instanceMatrix.needsUpdate = true
    malha.current.instanceColor.needsUpdate = true
    malha.current.computeBoundingSphere()
  }, [])
  return (
    <group position={posicao}>
      <mesh position={[0, -0.4, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 6]} />
        <meshStandardMaterial color="#c9a46a" />
      </mesh>
      <instancedMesh ref={malha} args={[undefined, undefined, quantas]} castShadow>
        <coneGeometry args={[0.04, 0.2, 7]} />
        <meshStandardMaterial roughness={0.45} />
      </instancedMesh>
    </group>
  )
}

// Cordão de papel picado entre dois pontos, com uma leve barriga
export function PapelPicado({ de, ate, altura, frente, quantas, inicio = 0 }) {
  const recorte = useTextura(
    128,
    160,
    (ctx, l, a) => {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, l, a - 18)
      for (let i = 0; i < 4; i++) {
        ctx.beginPath()
        ctx.arc(16 + i * 32, a - 18, 16, 0, Math.PI)
        ctx.fill()
      }
      // Furos que formam o desenho
      ctx.globalCompositeOperation = 'destination-out'
      const furo = (x, y, r) => {
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      furo(64, 70, 13)
      for (let i = 0; i < 8; i++) {
        furo(64 + Math.cos((i * Math.PI) / 4) * 33, 70 + Math.sin((i * Math.PI) / 4) * 33, 8)
      }
      for (let i = 0; i < 6; i++) {
        furo(14 + i * 20, 16, 6)
        furo(14 + i * 20, 124, 6)
      }
    },
    'papel',
  )
  const bandeiras = useMemo(
    () =>
      Array.from({ length: quantas }, (_, i) => {
        const t = (i + 0.5) / quantas
        return [de + (ate - de) * t, altura - Math.sin(t * Math.PI) * 0.28]
      }),
    [de, ate, altura, quantas],
  )
  return (
    <>
      {bandeiras.map(([x, y], i) => (
        <mesh key={i} position={[x, y - 0.17, frente]} rotation={[0, 0, Math.sin(i * 1.7) * 0.06]}>
          <planeGeometry args={[0.28, 0.34]} />
          <meshBasicMaterial
            map={recorte}
            color={CORES_DE_FESTA[(i + inicio) % CORES_DE_FESTA.length]}
            alphaTest={0.5}
            side={DoubleSide}
          />
        </mesh>
      ))}
    </>
  )
}

export function Arandela({ posicao }) {
  return (
    <group position={posicao}>
      <mesh position={[0, 0.2, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.22, 8]} />
        <meshStandardMaterial {...FERRO} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.13, 0.08, 0.28, 6]} />
        <meshStandardMaterial color="#ffe3a8" emissive="#ffb347" emissiveIntensity={1.3} />
      </mesh>
      <mesh position={[0, 0.19, 0]} castShadow>
        <coneGeometry args={[0.18, 0.12, 6]} />
        <meshStandardMaterial {...FERRO} />
      </mesh>
      <mesh position={[0, -0.17, 0]}>
        <cylinderGeometry args={[0.09, 0.04, 0.06, 6]} />
        <meshStandardMaterial {...FERRO} />
      </mesh>
    </group>
  )
}

// Pontas das telhas na beirada do telhado
export function Beirada({ largura, altura, frente, giro }) {
  const malha = useRef(null)
  const quantas = Math.floor(largura / 0.25)
  useLayoutEffect(() => {
    const apoio = new Object3D()
    const cor = new Color()
    const tons = ['#c4602f', '#b04f27', '#d1743c', '#9c4524']
    for (let i = 0; i < quantas; i++) {
      apoio.position.set(-largura / 2 + (i + 0.5) * (largura / quantas), altura, frente)
      apoio.rotation.set(Math.PI / 2 + giro, 0, 0)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, apoio.matrix)
      malha.current.setColorAt(i, cor.set(tons[Math.floor(sorteio(i) * tons.length)]))
    }
    malha.current.instanceMatrix.needsUpdate = true
    malha.current.instanceColor.needsUpdate = true
    malha.current.computeBoundingSphere()
  }, [largura, altura, frente, giro, quantas])
  const formato = useMemo(() => [0.095, 0.095, 0.42, 10, 1, false, Math.PI / 2, Math.PI], [])
  return (
    <instancedMesh ref={malha} args={[undefined, undefined, quantas]} castShadow>
      <cylinderGeometry args={formato} />
      <meshStandardMaterial roughness={0.85} side={DoubleSide} />
    </instancedMesh>
  )
}
