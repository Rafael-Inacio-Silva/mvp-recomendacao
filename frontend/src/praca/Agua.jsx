import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, Object3D, RepeatWrapping, Vector3 } from 'three'

// Água da fonte feita no código: superfície com ondas, jatos em gotas e anéis onde elas caem
const NIVEL = 0.597
const RAIO_AGUA = 1.52
const BICO = 0.98
const GRAVIDADE = 5.5

const sorteio = (n) => {
  const valor = Math.sin(n * 91.7) * 43758.5453
  return valor - Math.floor(valor)
}

// Cada jato é uma parábola: velocidade para fora, velocidade para cima e abertura das gotas
const ARCOS = 8
const JATOS = [
  ...Array.from({ length: ARCOS }, (_, i) => ({
    angulo: ((i + 0.5) / ARCOS) * Math.PI * 2,
    origem: 0.13,
    alcance: 1.02,
    subida: 2.55,
    abertura: 0.035,
    gotas: 90,
  })),
  { angulo: 0, origem: 0, alcance: 0, subida: 3.2, abertura: 0.22, gotas: 240 },
]

// Tempo até a gota voltar à superfície
const duracao = (subida) =>
  (subida + Math.sqrt(subida * subida + 2 * GRAVIDADE * (BICO - NIVEL))) / GRAVIDADE

const GOTAS = JATOS.flatMap((jato, j) =>
  Array.from({ length: jato.gotas }, (_, i) => {
    const n = j * 1000 + i + 1
    const voo = duracao(jato.subida)
    const alcance = jato.alcance / voo
    const direcao = jato.alcance ? jato.angulo : sorteio(n) * Math.PI * 2
    // No jato central, a abertura espalha as gotas em todas as direções
    const fora = alcance + (jato.alcance ? 0 : sorteio(n + 0.2) * jato.abertura)
    const desvio = jato.alcance ? (sorteio(n + 0.4) - 0.5) * jato.abertura * 2 : 0
    const subida = jato.subida * (0.97 + sorteio(n + 0.6) * 0.06)
    return {
      x: Math.cos(direcao) * jato.origem,
      z: Math.sin(direcao) * jato.origem,
      vx: Math.cos(direcao + desvio) * fora,
      vz: Math.sin(direcao + desvio) * fora,
      vy: subida,
      voo: duracao(subida),
      fase: (i + sorteio(n + 0.8) * 0.8) / jato.gotas,
      raio: 0.012 + sorteio(n + 1) * 0.012,
    }
  }),
)

function Jatos({ parado }) {
  const malha = useRef(null)
  const apoio = useMemo(() => new Object3D(), [])
  const acima = useMemo(() => new Vector3(0, 1, 0), [])
  const sentido = useMemo(() => new Vector3(), [])

  function posicionar(tempo) {
    GOTAS.forEach((g, i) => {
      const t = ((tempo / g.voo + g.fase) % 1) * g.voo
      apoio.position.set(g.x + g.vx * t, BICO + g.vy * t - (GRAVIDADE * t * t) / 2, g.z + g.vz * t)
      // A gota se alonga na direção do movimento
      sentido.set(g.vx, g.vy - GRAVIDADE * t, g.vz)
      const rapidez = sentido.length()
      apoio.quaternion.setFromUnitVectors(acima, sentido.normalize())
      apoio.scale.set(g.raio, g.raio * (1.2 + rapidez * 1.1), g.raio)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, apoio.matrix)
    })
    malha.current.instanceMatrix.needsUpdate = true
  }

  useLayoutEffect(() => posicionar(0), [])
  useFrame(({ clock }) => !parado && posicionar(clock.elapsedTime))

  return (
    <instancedMesh ref={malha} args={[null, null, GOTAS.length]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#e4f6fa" transparent opacity={0.72} depthWrite={false} />
    </instancedMesh>
  )
}

// Anéis que se abrem onde cada arco toca a água
function Respingos({ parado }) {
  const grupo = useRef(null)
  useFrame(({ clock }) => {
    if (parado) return
    grupo.current.children.forEach((anel, i) => {
      const t = (clock.elapsedTime * 1.3 + i * 0.37) % 1
      anel.scale.setScalar(0.05 + t * 0.24)
      anel.material.opacity = (1 - t) * 0.55
    })
  })
  return (
    <group ref={grupo}>
      {JATOS.slice(0, ARCOS).flatMap((jato, i) =>
        [0, 1].map((k) => {
          const distancia = jato.origem + jato.alcance
          return (
            <mesh
              key={i + '-' + k}
              position={[
                Math.cos(jato.angulo) * distancia,
                NIVEL + 0.008,
                Math.sin(jato.angulo) * distancia,
              ]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={0.15}
            >
              <ringGeometry args={[0.72, 1, 18]} />
              <meshBasicMaterial color="#f2fcff" transparent opacity={0.3} depthWrite={false} />
            </mesh>
          )
        }),
      )}
    </group>
  )
}

// Mapa normal de ondas, desenhado com senos de período inteiro para repetir sem emenda
function criarOndas() {
  const lado = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = lado
  const ctx = canvas.getContext('2d')
  const imagem = ctx.createImageData(lado, lado)
  const ondas = [
    [3, 1, 0.9],
    [-2, 4, 0.7],
    [5, -3, 0.45],
    [1, 7, 0.3],
    [8, 5, 0.2],
  ]
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      let dx = 0
      let dy = 0
      ondas.forEach(([a, b, forca], i) => {
        const fase = Math.cos(((a * x + b * y) / lado) * Math.PI * 2 + i * 1.9) * forca
        dx += (fase * a) / 22
        dy += (fase * b) / 22
      })
      const n = new Vector3(-dx, dy, 1).normalize()
      imagem.data.set(
        [(n.x + 1) * 127.5, (n.y + 1) * 127.5, (n.z + 1) * 127.5, 255],
        (y * lado + x) * 4,
      )
    }
  }
  ctx.putImageData(imagem, 0, 0)
  const textura = new CanvasTexture(canvas)
  textura.wrapS = textura.wrapT = RepeatWrapping
  return textura
}

function Superficie({ parado }) {
  const ondas = useMemo(criarOndas, [])
  useEffect(() => () => ondas.dispose(), [ondas])
  useFrame((_, delta) => {
    if (parado) return
    ondas.offset.x = (ondas.offset.x + delta * 0.035) % 1
    ondas.offset.y = (ondas.offset.y + delta * 0.022) % 1
  })
  return (
    <mesh position={[0, NIVEL, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[RAIO_AGUA, 8]} />
      <meshStandardMaterial
        color="#4f9aa8"
        emissive="#1d4f5c"
        emissiveIntensity={0.35}
        normalMap={ondas}
        normalScale={[0.7, 0.7]}
        metalness={0}
        roughness={0.18}
      />
    </mesh>
  )
}

export default function Agua() {
  // Com a redução de movimento ligada no sistema, a água fica parada
  const parado = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  return (
    <>
      <Superficie parado={parado} />
      {/* Bico de pedra de onde saem os jatos */}
      <mesh position={[0, (NIVEL + BICO) / 2 - 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.24, BICO - NIVEL, 8]} />
        <meshStandardMaterial color="#b9b0a4" roughness={0.9} flatShading />
      </mesh>
      <Jatos parado={parado} />
      <Respingos parado={parado} />
    </>
  )
}
