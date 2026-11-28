import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import {
  AdditiveBlending,
  Color,
  Curve,
  Float32BufferAttribute,
  LinearFilter,
  Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { FILETE, LUZ_NO_FUNDO, MAXIMO_DE_IMPACTOS, SUPERFICIE } from './aguaShaders'
import { BACIA, TACAS } from './fonteMedidas'

// Água da fonte feita no código: superfícies transparentes, filetes, respingos e fundo
const GRAVIDADE = 5.5
const [GRANDE, PEQUENA] = TACAS
const SOL = new Vector3(14, 22, 9).normalize()
const FUNDO_DA_BACIA = 0.346

const sorteio = (n) => {
  const valor = Math.sin(n * 91.7) * 43758.5453
  return valor - Math.floor(valor)
}

const ARCOS = {
  fios: 8,
  raio: 1.8,
  altura: 0.9,
  fim: BACIA.nivel,
  fora: -0.62,
  subida: 2.3,
  grossura: [0.022, 0.014],
}
const FLUXOS = [
  ARCOS,
  // Cascata da taça grande para a bacia
  {
    fios: 28,
    raio: 0.975,
    altura: 1.785,
    fim: BACIA.nivel,
    fora: 0.34,
    subida: 0.15,
    grossura: [0.017, 0.008],
  },
  // Cascata da taça pequena para a taça grande
  {
    fios: 16,
    raio: 0.395,
    altura: 2.408,
    fim: GRANDE.nivel,
    fora: 0.3,
    subida: 0.12,
    grossura: [0.012, 0.006],
  },
  // Esguicho do topo, que cai na taça pequena
  {
    fios: 7,
    raio: 0.012,
    altura: 2.9,
    fim: PEQUENA.nivel,
    fora: 0.27,
    subida: 1.35,
    grossura: [0.013, 0.006],
  },
]

// Tempo até a água chegar à altura final
const duracao = (f) =>
  (f.subida + Math.sqrt(f.subida * f.subida + 2 * GRAVIDADE * (f.altura - f.fim))) / GRAVIDADE
const alcance = (f) => f.raio + f.fora * duracao(f)
const anguloDo = (i, total) => ((i + 0.5) / total) * Math.PI * 2

// Caminho em parábola de um fio de água
class Queda extends Curve {
  constructor(fluxo, angulo) {
    super()
    this.fluxo = fluxo
    this.angulo = angulo
  }

  getPoint(u, destino = new Vector3()) {
    const { raio, altura, fora, subida } = this.fluxo
    const t = u * duracao(this.fluxo)
    const distancia = raio + fora * t
    return destino.set(
      Math.cos(this.angulo) * distancia,
      altura + subida * t - (GRAVIDADE * t * t) / 2,
      Math.sin(this.angulo) * distancia,
    )
  }
}

// Um tubo por fio, todos reunidos em uma só peça
function criarFiletes() {
  const partes = []
  let numero = 0
  for (const fluxo of FLUXOS) {
    for (let i = 0; i < fluxo.fios; i++) {
      const curva = new Queda(fluxo, anguloDo(i, fluxo.fios) + (sorteio(i + 3) - 0.5) * 0.03)
      const gomos = 40
      const lados = 8
      const tubo = new TubeGeometry(curva, gomos, 1, lados, false)
      const posicao = tubo.getAttribute('position')
      const uv = tubo.getAttribute('uv')
      const comprimento = curva.getLength()
      const percurso = []
      const centro = new Vector3()
      const ponto = new Vector3()
      for (let g = 0; g <= gomos; g++) {
        const u = g / gomos
        curva.getPointAt(u, centro)
        // O fio afina durante a queda
        const [no_comeco, no_fim] = fluxo.grossura
        const raio = no_comeco + (no_fim - no_comeco) * u
        for (let l = 0; l <= lados; l++) {
          const v = g * (lados + 1) + l
          ponto.fromBufferAttribute(posicao, v).sub(centro).multiplyScalar(raio).add(centro)
          posicao.setXYZ(v, ponto.x, ponto.y, ponto.z)
          uv.setX(v, u * comprimento)
          percurso.push(u)
        }
      }
      const semente = sorteio(++numero)
      tubo.setAttribute('percurso', new Float32BufferAttribute(percurso, 1))
      tubo.setAttribute(
        'semente',
        new Float32BufferAttribute(new Array(percurso.length).fill(semente), 1),
      )
      partes.push(tubo)
    }
  }
  const junto = mergeGeometries(partes)
  partes.forEach((p) => p.dispose())
  return junto
}

// Onde cada fio toca a água, separado pelo nível de cada superfície
const impactosEm = (nivel) =>
  FLUXOS.filter((f) => f.fim === nivel).flatMap((f) =>
    Array.from({ length: f.fios }, (_, i) => {
      const angulo = anguloDo(i, f.fios)
      return new Vector2(Math.cos(angulo) * alcance(f), Math.sin(angulo) * alcance(f))
    }),
  )

// A bacia é octogonal; as taças são redondas
const SUPERFICIES = [
  { nivel: BACIA.nivel, raio: BACIA.interno - 0.005, lados: 8, giro: BACIA.giro },
  ...TACAS.map(({ nivel, agua }) => ({ nivel, raio: agua, lados: 48, giro: 0 })),
].map((s) => {
  // Quando há mais fios do que o limite, fica um a cada tantos
  const todos = impactosEm(s.nivel)
  const passo = Math.max(todos.length / MAXIMO_DE_IMPACTOS, 1)
  const usados = Array.from(
    { length: Math.min(todos.length, MAXIMO_DE_IMPACTOS) },
    (_, i) => todos[Math.floor(i * passo)],
  )
  return { ...s, impactos: usados, todos }
})

function Superficie({ nivel, raio, lados, giro, impactos, ceu, tempo }) {
  const uniformes = useMemo(
    () => ({
      ceu: { value: ceu },
      tempo,
      sol: { value: SOL },
      quantos: { value: impactos.length },
      impactos: {
        value: Array.from({ length: MAXIMO_DE_IMPACTOS }, (_, i) => impactos[i] || new Vector2()),
      },
    }),
    [ceu, tempo, impactos],
  )
  return (
    <mesh position={[0, nivel, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <circleGeometry args={[raio, lados, giro]} />
      <shaderMaterial {...SUPERFICIE} uniforms={uniformes} transparent depthWrite={false} />
    </mesh>
  )
}

// Gotinhas que saltam onde a água cai
const SALTOS = SUPERFICIES.flatMap(({ nivel, todos }, s) =>
  todos.flatMap((ponto, p) =>
    Array.from({ length: 12 }, (_, i) => {
      const n = s * 10000 + p * 100 + i + 1
      const subida = 0.35 + sorteio(n) * 0.65
      const angulo = sorteio(n + 0.2) * Math.PI * 2
      const fora = 0.08 + sorteio(n + 0.4) * 0.22
      return {
        x: ponto.x,
        y: nivel,
        z: ponto.y,
        vx: Math.cos(angulo) * fora,
        vz: Math.sin(angulo) * fora,
        vy: subida,
        voo: (2 * subida) / GRAVIDADE,
        fase: sorteio(n + 0.6),
        raio: 0.004 + sorteio(n + 0.8) * 0.006,
      }
    }),
  ),
)

function Respingos({ parado }) {
  const malha = useRef(null)
  const apoio = useMemo(() => new Object3D(), [])
  function posicionar(tempo) {
    SALTOS.forEach((g, i) => {
      const t = ((tempo / g.voo + g.fase) % 1) * g.voo
      apoio.position.set(g.x + g.vx * t, g.y + g.vy * t - (GRAVIDADE * t * t) / 2, g.z + g.vz * t)
      apoio.scale.set(g.raio, g.raio * 1.5, g.raio)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, apoio.matrix)
    })
    malha.current.instanceMatrix.needsUpdate = true
  }
  useLayoutEffect(() => posicionar(0), [])
  useFrame(({ clock }) => !parado && posicionar(clock.elapsedTime))
  return (
    <instancedMesh
      ref={malha}
      args={[undefined, undefined, SALTOS.length]}
      frustumCulled={false}
      renderOrder={3}
    >
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#e2f4fb" transparent opacity={0.6} depthWrite={false} />
    </instancedMesh>
  )
}

// Moedas jogadas na fonte, vistas através da água
function MoedasNoFundo() {
  const malha = useRef(null)
  const quantas = 70
  useLayoutEffect(() => {
    const apoio = new Object3D()
    const cor = new Color()
    for (let i = 0; i < quantas; i++) {
      const angulo = sorteio(i + 11) * Math.PI * 2
      const raio = 0.55 + sorteio(i + 12) * 1.15
      apoio.position.set(Math.cos(angulo) * raio, FUNDO_DA_BACIA + 0.012, Math.sin(angulo) * raio)
      apoio.rotation.set((sorteio(i + 13) - 0.5) * 0.3, 0, (sorteio(i + 14) - 0.5) * 0.3)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, apoio.matrix)
      malha.current.setColorAt(i, cor.set(i % 3 ? '#e0b04a' : '#c9ccd0'))
    }
    malha.current.instanceMatrix.needsUpdate = true
    malha.current.instanceColor.needsUpdate = true
  }, [])
  return (
    <instancedMesh ref={malha} args={[undefined, undefined, quantas]}>
      <cylinderGeometry args={[0.045, 0.045, 0.01, 14]} />
      <meshStandardMaterial metalness={0.6} roughness={0.3} emissive="#3a2c0a" />
    </instancedMesh>
  )
}

export default function Agua() {
  // Com a redução de movimento ligada no sistema, a água fica parada
  const parado = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const tempo = useMemo(() => ({ value: 0 }), [])
  useFrame((_, delta) => {
    if (!parado) tempo.value += Math.min(delta, 0.1)
  })

  const original = useLoader(TextureLoader, '/texturas/ceu.webp')
  const ceu = useMemo(() => {
    const copia = original.clone()
    copia.wrapS = RepeatWrapping
    copia.colorSpace = SRGBColorSpace
    // Sem mipmaps, para não aparecer risco na volta do panorama
    copia.generateMipmaps = false
    copia.minFilter = LinearFilter
    copia.needsUpdate = true
    return copia
  }, [original])
  const filetes = useMemo(criarFiletes, [])
  useEffect(
    () => () => {
      ceu.dispose()
      filetes.dispose()
    },
    [ceu, filetes],
  )
  const uniformesDoFilete = useMemo(() => ({ tempo, sol: { value: SOL } }), [tempo])
  const uniformesDoFundo = useMemo(() => ({ tempo }), [tempo])

  return (
    <>
      {/* Fundo molhado, com a rede de luz e as moedas */}
      <mesh position={[0, FUNDO_DA_BACIA, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[BACIA.interno - 0.005, 8, BACIA.giro]} />
        <meshStandardMaterial color="#6f8587" roughness={0.35} />
      </mesh>
      <mesh position={[0, FUNDO_DA_BACIA + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[BACIA.interno - 0.01, 8, BACIA.giro]} />
        <shaderMaterial
          {...LUZ_NO_FUNDO}
          uniforms={uniformesDoFundo}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
        />
      </mesh>
      <MoedasNoFundo />

      {SUPERFICIES.map(({ todos, ...superficie }) => (
        <Superficie key={superficie.nivel} {...superficie} ceu={ceu} tempo={tempo} />
      ))}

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

      <mesh geometry={filetes} renderOrder={2}>
        <shaderMaterial {...FILETE} uniforms={uniformesDoFilete} transparent depthWrite={false} />
      </mesh>
      <Respingos parado={parado} />
    </>
  )
}
