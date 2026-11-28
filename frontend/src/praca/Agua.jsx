import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, Object3D, RepeatWrapping, Vector3 } from 'three'
import { BACIA, TACAS } from './fonteMedidas'

// Água da fonte feita no código: superfícies com ondas, jatos, cascatas e anéis onde a água cai
const GRAVIDADE = 5.5
const [GRANDE, PEQUENA] = TACAS

const sorteio = (n) => {
  const valor = Math.sin(n * 91.7) * 43758.5453
  return valor - Math.floor(valor)
}

// Cada fio é uma parábola que sai de um raio da fonte; velocidade positiva vai para fora
const ARCOS = {
  fios: 8,
  gotas: 70,
  raio: 1.8,
  altura: 0.9,
  fim: BACIA.nivel,
  fora: -0.62,
  subida: 2.3,
  espessura: 0.013,
}
const FLUXOS = [
  ARCOS,
  // Cascata da taça grande para a bacia
  {
    fios: 28,
    gotas: 30,
    raio: 0.98,
    altura: 1.775,
    fim: BACIA.nivel,
    fora: 0.34,
    subida: 0.15,
    espessura: 0.01,
  },
  // Cascata da taça pequena para a taça grande
  {
    fios: 16,
    gotas: 24,
    raio: 0.4,
    altura: 2.4,
    fim: GRANDE.nivel,
    fora: 0.3,
    subida: 0.12,
    espessura: 0.008,
  },
]
// Esguicho do topo, que se abre e cai na taça pequena
const ESGUICHO = { gotas: 150, altura: 2.88, fim: PEQUENA.nivel, subida: 1.45, abertura: 0.3 }

// Tempo até a gota chegar à altura final
const duracao = (subida, queda) =>
  (subida + Math.sqrt(subida * subida + 2 * GRAVIDADE * queda)) / GRAVIDADE

// Direção de cada arco, no meio das faces e das quinas do octógono
const anguloDo = (i, total) => ((i + 0.5) / total) * Math.PI * 2

function gota(angulo, raio, altura, fim, fora, subida, fase, espessura) {
  return {
    x: Math.cos(angulo) * raio,
    y: altura,
    z: Math.sin(angulo) * raio,
    vx: Math.cos(angulo) * fora,
    vz: Math.sin(angulo) * fora,
    vy: subida,
    voo: duracao(subida, altura - fim),
    fase,
    espessura,
  }
}

const GOTAS = [
  ...FLUXOS.flatMap((f, j) =>
    Array.from({ length: f.fios * f.gotas }, (_, n) => {
      const fio = Math.floor(n / f.gotas)
      const semente = j * 10000 + n + 1
      return gota(
        anguloDo(fio, f.fios) + (sorteio(semente) - 0.5) * 0.025,
        f.raio,
        f.altura,
        f.fim,
        f.fora * (0.96 + sorteio(semente + 0.2) * 0.08),
        f.subida * (0.98 + sorteio(semente + 0.4) * 0.04),
        ((n % f.gotas) + sorteio(semente + 0.6) * 0.8) / f.gotas + sorteio(fio),
        f.espessura * (0.75 + sorteio(semente + 0.8) * 0.5),
      )
    }),
  ),
  ...Array.from({ length: ESGUICHO.gotas }, (_, n) =>
    gota(
      sorteio(n + 1) * Math.PI * 2,
      0,
      ESGUICHO.altura,
      ESGUICHO.fim,
      sorteio(n + 1.2) * ESGUICHO.abertura,
      ESGUICHO.subida * (0.9 + sorteio(n + 1.4) * 0.15),
      n / ESGUICHO.gotas,
      0.008 + sorteio(n + 1.6) * 0.008,
    ),
  ),
]

// Onde cada fio toca a água
const alcance = (f) => f.raio + f.fora * duracao(f.subida, f.altura - f.fim)
const RESPINGOS = FLUXOS.flatMap((f) =>
  Array.from({ length: Math.min(f.fios, 14) }, (_, i) => {
    const angulo = anguloDo(i, Math.min(f.fios, 14))
    const raio = alcance(f)
    return [Math.cos(angulo) * raio, f.fim + 0.006, Math.sin(angulo) * raio]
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
      apoio.position.set(g.x + g.vx * t, g.y + g.vy * t - (GRAVIDADE * t * t) / 2, g.z + g.vz * t)
      // A gota se alonga na direção do movimento
      sentido.set(g.vx, g.vy - GRAVIDADE * t, g.vz)
      const rapidez = sentido.length()
      apoio.quaternion.setFromUnitVectors(acima, sentido.normalize())
      apoio.scale.set(g.espessura, g.espessura * (1.6 + rapidez * 1.7), g.espessura)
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

// Anéis que se abrem onde a água cai
function Respingos({ parado }) {
  const grupo = useRef(null)
  useFrame(({ clock }) => {
    if (parado) return
    grupo.current.children.forEach((anel, i) => {
      const t = (clock.elapsedTime * 1.3 + i * 0.37) % 1
      anel.scale.setScalar(0.03 + t * 0.13)
      anel.material.opacity = (1 - t) * 0.5
    })
  })
  return (
    <group ref={grupo}>
      {RESPINGOS.map((posicao, i) => (
        <mesh key={i} position={posicao} rotation={[-Math.PI / 2, 0, 0]} scale={0.09}>
          <ringGeometry args={[0.72, 1, 18]} />
          <meshBasicMaterial color="#f2fcff" transparent opacity={0.3} depthWrite={false} />
        </mesh>
      ))}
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

// A bacia é octogonal; as taças são redondas
const SUPERFICIES = [
  { nivel: BACIA.nivel, raio: BACIA.interno - 0.005, lados: 8, giro: BACIA.giro },
  ...TACAS.map(({ nivel, agua }) => ({ nivel, raio: agua, lados: 48, giro: 0 })),
]

function Superficies({ parado }) {
  const ondas = useMemo(criarOndas, [])
  useEffect(() => () => ondas.dispose(), [ondas])
  useFrame((_, delta) => {
    if (parado) return
    ondas.offset.x = (ondas.offset.x + delta * 0.035) % 1
    ondas.offset.y = (ondas.offset.y + delta * 0.022) % 1
  })
  return SUPERFICIES.map(({ nivel, raio, lados, giro }) => (
    <mesh key={nivel} position={[0, nivel, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[raio, lados, giro]} />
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
  ))
}

export default function Agua() {
  // Com a redução de movimento ligada no sistema, a água fica parada
  const parado = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  return (
    <>
      <Superficies parado={parado} />
      {/* Bicos de bronze de onde saem os arcos da bacia */}
      {Array.from({ length: ARCOS.fios }, (_, i) => {
        const angulo = anguloDo(i, ARCOS.fios)
        return (
          <mesh
            key={i}
            position={[
              Math.cos(angulo) * ARCOS.raio,
              (BACIA.nivel + ARCOS.altura) / 2 - 0.02,
              Math.sin(angulo) * ARCOS.raio,
            ]}
            castShadow
          >
            <cylinderGeometry args={[0.028, 0.045, ARCOS.altura - BACIA.nivel + 0.04, 10]} />
            <meshStandardMaterial color="#6f5a38" metalness={0.45} roughness={0.5} />
          </mesh>
        )
      })}
      <Jatos parado={parado} />
      <Respingos parado={parado} />
    </>
  )
}
