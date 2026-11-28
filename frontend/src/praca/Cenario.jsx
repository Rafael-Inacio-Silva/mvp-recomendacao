import React, { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { RepeatWrapping } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { BANCO, BANCOS, CANTEIROS, FONTE, MESAS, POSTES, TAMANHO_CANTEIRO } from './layout'
import { useTextura } from './textura'

// Modelos CC0 da Kenney (ver public/modelos/LICENCA.md)
const MODELOS = {
  fonte: '/modelos/pavement-fountain.glb',
  arvores: '/modelos/grass-trees.glb',
  arvoresAltas: '/modelos/grass-trees-tall.glb',
}

function Modelo({ url, posicao, escala, giro = 0 }) {
  const { scene } = useLoader(GLTFLoader, url)
  const copia = useMemo(() => {
    const nova = scene.clone()
    nova.traverse((parte) => {
      if (parte.isMesh) {
        parte.castShadow = true
        parte.receiveShadow = true
      }
    })
    return nova
  }, [scene])
  return <primitive object={copia} position={posicao} scale={escala} rotation={[0, giro, 0]} />
}

function Piso() {
  // Pedras em dois tons, repetidas pelo chão
  const textura = useTextura(
    256,
    256,
    (ctx) => {
      const tons = ['#cdbfa6', '#c3b49a', '#d3c6ae', '#bfb197']
      ctx.fillStyle = '#a99c85'
      ctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = tons[(i * 7 + Math.floor(i / 4)) % tons.length]
        ctx.fillRect((i % 4) * 64 + 2, Math.floor(i / 4) * 64 + 2, 60, 60)
      }
    },
    'piso',
  )
  useEffect(() => {
    textura.wrapS = textura.wrapT = RepeatWrapping
    textura.repeat.set(8, 8)
    textura.needsUpdate = true
  }, [textura])
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={textura} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#7e9b62" />
      </mesh>
      {/* Anel de pedra em volta da fonte */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <ringGeometry args={[3.3, 4.2, 24]} />
        <meshStandardMaterial color="#a8765a" flatShading />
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

// Árvores fora da área de caminhada, para fechar o horizonte
const ARVORES_AO_FUNDO = []
for (let i = -24; i <= 24; i += 8) {
  ARVORES_AO_FUNDO.push([i, -24], [i, 24])
  if (Math.abs(i) < 24) ARVORES_AO_FUNDO.push([-24, i], [24, i])
}

export default function Cenario() {
  return (
    <>
      <Piso />
      <Modelo url={MODELOS.fonte} posicao={[0, 0.02, 0]} escala={FONTE.escala} />
      {CANTEIROS.map(([x, z], i) => (
        <Modelo
          key={i}
          url={i % 2 ? MODELOS.arvores : MODELOS.arvoresAltas}
          posicao={[x, 0.01, z]}
          escala={TAMANHO_CANTEIRO}
          giro={(i * Math.PI) / 2}
        />
      ))}
      {ARVORES_AO_FUNDO.map(([x, z], i) => (
        <Modelo
          key={x + ',' + z}
          url={i % 3 ? MODELOS.arvoresAltas : MODELOS.arvores}
          posicao={[x, 0, z]}
          escala={8}
          giro={(i * Math.PI) / 2}
        />
      ))}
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
