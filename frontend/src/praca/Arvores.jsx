import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { useLoader } from '@react-three/fiber'
import { DoubleSide, Matrix4, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { CANTEIROS, TAMANHO_CANTEIRO } from './layout'
import MaterialDoGramado from './Gramado'

// Modelos CC0 do Quaternius (ver public/modelos/LICENCA.md)
const ARQUIVOS = ['/modelos/arvores/arvore.glb', '/modelos/arvores/pinheiro.glb']

// Variação fixa por posição, para a mata não ficar toda igual
const sorteio = (n) => {
  const valor = Math.sin(n * 127.1) * 43758.5453
  return valor - Math.floor(valor)
}

// Em cada canteiro, uma árvore e um pinheiro
const DOS_CANTEIROS = [[], []]
CANTEIROS.forEach(([x, z], i) => {
  const [sx, sz] = [Math.sign(x), Math.sign(z)]
  DOS_CANTEIROS[0].push({ x: x - sx * 0.55, z: z - sz * 0.4, escala: 0.82, giro: i * 1.7 })
  DOS_CANTEIROS[1].push({ x: x + sx * 0.8, z: z + sz * 0.75, escala: 0.56, giro: i * 2.3 })
})

// Duas fileiras fora da área de caminhada, para fechar o horizonte
const DO_FUNDO = [[], []]
let semente = 0
for (const [distancia, passo] of [
  [22.5, 5],
  [28, 5.6],
]) {
  for (let i = -distancia; i <= distancia - 1; i += passo) {
    for (const [x, z] of [
      [i, -distancia],
      [distancia, i],
      [-i, distancia],
      [-distancia, -i],
    ]) {
      const n = ++semente
      DO_FUNDO[sorteio(n) < 0.55 ? 1 : 0].push({
        x: x + (sorteio(n + 0.3) - 0.5) * 2,
        z: z + (sorteio(n + 0.6) - 0.5) * 2,
        escala: 0.8 + sorteio(n + 0.9) * 0.35,
        giro: sorteio(n + 1.2) * Math.PI * 2,
      })
    }
  }
}

// Luz própria das folhas, com a mesma textura: clareia a face contra o sol
const LUZ_DAS_FOLHAS = 0.08

// Casca e folhas não são metal; folhas com recorte pela transparência, sem ordenar as faces
function ajustar(material) {
  const novo = material.clone()
  novo.metalness = 0
  if (material.name.startsWith('Leaves')) {
    novo.transparent = false
    novo.depthWrite = true
    novo.alphaTest = 0.5
    novo.side = DoubleSide
    novo.emissive.set('#ffffff')
    novo.emissiveMap = novo.map
    novo.emissiveIntensity = LUZ_DAS_FOLHAS
  }
  return novo
}

// Todas as cópias de uma parte da árvore são desenhadas de uma vez
function Copias({ parte, lugares, sombra }) {
  const malha = useRef(null)
  const material = useMemo(() => ajustar(parte.material), [parte])
  useLayoutEffect(() => {
    const apoio = new Object3D()
    const matriz = new Matrix4()
    lugares.forEach(({ x, z, escala, giro }, i) => {
      apoio.position.set(x, 0, z)
      apoio.rotation.y = giro
      apoio.scale.setScalar(escala)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, matriz.multiplyMatrices(apoio.matrix, parte.matrixWorld))
    })
    malha.current.instanceMatrix.needsUpdate = true
    malha.current.computeBoundingSphere()
  }, [parte, lugares])
  return (
    <instancedMesh
      ref={malha}
      args={[parte.geometry, material, lugares.length]}
      castShadow={sombra}
      receiveShadow={sombra}
    />
  )
}

function Canteiro({ x, z }) {
  const borda = 0.22
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <boxGeometry args={[TAMANHO_CANTEIRO, 0.26, TAMANHO_CANTEIRO]} />
        <meshStandardMaterial color="#a8998a" flatShading />
      </mesh>
      <mesh position={[0, 0.28, 0]} receiveShadow>
        <boxGeometry args={[TAMANHO_CANTEIRO - borda * 2, 0.06, TAMANHO_CANTEIRO - borda * 2]} />
        <MaterialDoGramado tamanho={TAMANHO_CANTEIRO - borda * 2} />
      </mesh>
    </group>
  )
}

export default function Arvores() {
  const modelos = useLoader(GLTFLoader, ARQUIVOS)
  const partes = useMemo(
    () =>
      modelos.map(({ scene }) => {
        scene.updateMatrixWorld(true)
        const malhas = []
        scene.traverse((parte) => parte.isMesh && malhas.push(parte))
        return malhas
      }),
    [modelos],
  )
  return (
    <>
      {CANTEIROS.map(([x, z]) => (
        <Canteiro key={x + ',' + z} x={x} z={z} />
      ))}
      {partes.map((malhas, tipo) =>
        malhas.map((parte) => (
          <React.Fragment key={tipo + parte.uuid}>
            <Copias parte={parte} lugares={DOS_CANTEIROS[tipo]} sombra />
            {/* As árvores do fundo não projetam sombra, para pesar menos */}
            <Copias parte={parte} lugares={DO_FUNDO[tipo]} sombra={false} />
          </React.Fragment>
        )),
      )}
    </>
  )
}
