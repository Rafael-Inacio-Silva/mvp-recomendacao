import React, { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { FONTE } from './layout'
import { useTexturaRepetida } from './texturas'
import Agua from './Agua'

// Modelo CC0 da Kenney (ver public/modelos/LICENCA.md)
const MODELO = '/modelos/pavement-fountain.glb'
const ELEVACAO = 0.02

// Parte do modelo a que cada triângulo pertence, pelas medidas originais
function parteDo(vertices) {
  const alturas = vertices.map((v) => v.y)
  const raio = Math.max(...vertices.map((v) => Math.hypot(v.x, v.z)))
  const topo = Math.max(...alturas)
  if (topo <= 0.051) return 'base'
  // O bloco central dá lugar aos jatos, e a água original, a um disco sem o furo do meio
  if (raio <= 0.163 && topo > 0.19) return null
  if (raio <= 0.273 && alturas.every((y) => Math.abs(y - 0.186) < 0.002)) return null
  return 'bacia'
}

// Separa base e bacia e calcula coordenadas de textura em metros, face a face
function separar(geometria) {
  const solta = geometria.toNonIndexed()
  const origem = solta.getAttribute('position')
  const partes = { base: [[], []], bacia: [[], []] }
  const acima = new Vector3(0, 1, 0)
  for (let i = 0; i < origem.count; i += 3) {
    const vertices = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(origem, i + k))
    const parte = parteDo(vertices)
    if (!parte) continue
    const [a, b, c] = vertices.map((v) =>
      v
        .clone()
        .multiply(new Vector3(...FONTE.escala))
        .setY(v.y * FONTE.escala[1] + ELEVACAO),
    )
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    const deitada = Math.abs(normal.y) > 0.9
    const eixoU = deitada ? new Vector3(1, 0, 0) : acima.clone().cross(normal).normalize()
    const eixoV = deitada ? new Vector3(0, 0, -1) : normal.clone().cross(eixoU).normalize()
    for (const v of [a, b, c]) {
      partes[parte][0].push(v.x, v.y, v.z)
      partes[parte][1].push(v.dot(eixoU), v.dot(eixoV))
    }
  }
  solta.dispose()
  return Object.fromEntries(
    Object.entries(partes).map(([nome, [posicoes, uv]]) => {
      const nova = new BufferGeometry()
      nova.setAttribute('position', new Float32BufferAttribute(posicoes, 3))
      nova.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      nova.computeVertexNormals()
      return [nome, nova]
    }),
  )
}

export default function Fonte() {
  const { scene } = useLoader(GLTFLoader, MODELO)
  const geometrias = useMemo(() => {
    let malha
    scene.traverse((parte) => parte.isMesh && (malha = parte))
    return separar(malha.geometry)
  }, [scene])
  useEffect(() => () => Object.values(geometrias).forEach((g) => g.dispose()), [geometrias])
  // As coordenadas já estão em metros: uma repetição da pedra por metro
  const pedra = useTexturaRepetida('pedra', 1)
  return (
    <>
      {/* A base é um pouco mais escura, para a bacia se destacar */}
      {[
        ['base', '#b9b4ad'],
        ['bacia', '#ffffff'],
      ].map(([nome, tom]) => (
        <mesh key={nome} geometry={geometrias[nome]} castShadow receiveShadow>
          <meshStandardMaterial
            {...pedra}
            color={tom}
            metalness={0}
            roughness={0.9}
            side={DoubleSide}
          />
        </mesh>
      ))}
      <Agua />
    </>
  )
}
