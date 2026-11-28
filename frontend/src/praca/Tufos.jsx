import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, Object3D } from 'three'
import { CANTEIROS, TAMANHO_CANTEIRO } from './layout'

// Tufos de grama e flores em volume, para o gramado não parecer um piso liso
const BORDA_DO_PISO = 20.15
const FIM_DOS_TUFOS = 30

const sorteio = (n) => {
  const valor = Math.sin(n * 78.233) * 43758.5453
  return valor - Math.floor(valor)
}

// Pontos nos canteiros e no gramado que começa onde o calçamento acaba
function espalhar(porCanteiro, fora, semente) {
  const lugares = []
  const meio = TAMANHO_CANTEIRO / 2 - 0.3
  CANTEIROS.forEach(([cx, cz], c) => {
    for (let i = 0; i < porCanteiro; i++) {
      const n = semente + c * 5000 + i
      lugares.push({
        x: cx + (sorteio(n + 0.1) * 2 - 1) * meio,
        y: 0.31,
        z: cz + (sorteio(n + 0.2) * 2 - 1) * meio,
        escala: 0.85 + sorteio(n + 0.3) * 0.55,
        giro: sorteio(n + 0.4) * Math.PI * 2,
        n,
      })
    }
  })
  for (let i = 0, n = semente + 30000; i < fora; n++) {
    const x = (sorteio(n + 0.1) * 2 - 1) * FIM_DOS_TUFOS
    const z = (sorteio(n + 0.2) * 2 - 1) * FIM_DOS_TUFOS
    if (Math.max(Math.abs(x), Math.abs(z)) < BORDA_DO_PISO) continue
    // Perto do calçamento os tufos são mais baixos e vão crescendo para fora
    const longe = Math.min((Math.max(Math.abs(x), Math.abs(z)) - BORDA_DO_PISO) / 3, 1)
    const escala = (1.3 + sorteio(n + 0.3) * 1.3) * (0.7 + longe * 0.3)
    lugares.push({ x, y: -0.03, z, escala, giro: sorteio(n + 0.4) * 6.28, n })
    i++
  }
  return lugares
}

const TUFOS = espalhar(480, 7600, 1)
const FLORES = espalhar(45, 420, 90000)

function geometriaDe(posicoes, cores) {
  const geometria = new BufferGeometry()
  geometria.setAttribute('position', new Float32BufferAttribute(posicoes, 3))
  geometria.setAttribute('color', new Float32BufferAttribute(cores, 3))
  // Todas as normais apontam para cima, para a lâmina receber a mesma luz do chão
  geometria.setAttribute(
    'normal',
    new Float32BufferAttribute(
      posicoes.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  )
  return geometria
}

// Um tufo: cinco lâminas finas e curvadas para fora, escuras embaixo e claras na ponta
function criarTufo() {
  const posicoes = []
  const cores = []
  const [baixo, meio, ponta] = ['#33561a', '#598a26', '#9cc24a'].map((c) => new Color(c))
  for (let i = 0; i < 5; i++) {
    const angulo = (i / 5) * Math.PI * 2 + sorteio(i) * 0.8
    const altura = 0.09 + sorteio(i + 0.5) * 0.08
    const abre = 0.025 + sorteio(i + 0.7) * 0.05
    const [dx, dz] = [Math.cos(angulo), Math.sin(angulo)]
    const ponto = (distancia, y, lado) => [
      dx * distancia - dz * lado,
      y,
      dz * distancia + dx * lado,
    ]
    const a = [ponto(0.012, 0, -0.012), baixo]
    const b = [ponto(0.012, 0, 0.012), baixo]
    const c = [ponto(0.012 + abre * 0.35, altura * 0.65, 0.008), meio]
    const d = [ponto(0.012 + abre * 0.35, altura * 0.65, -0.008), meio]
    const e = [ponto(0.012 + abre, altura, 0), ponta]
    for (const triangulo of [
      [a, b, c],
      [a, c, d],
      [d, c, e],
    ]) {
      // Os dois sentidos, para a lâmina aparecer dos dois lados
      for (const [vertice, cor] of [...triangulo, ...[...triangulo].reverse()]) {
        posicoes.push(...vertice)
        cores.push(cor.r, cor.g, cor.b)
      }
    }
  }
  return geometriaDe(posicoes, cores)
}

function Copias({ geometria, lugares, altura = 0, cores, comVertices }) {
  const malha = useRef(null)
  useLayoutEffect(() => {
    const apoio = new Object3D()
    const cor = new Color()
    lugares.forEach(({ x, y, z, escala, giro, n }, i) => {
      apoio.position.set(x, y + altura * escala, z)
      apoio.rotation.set(0, giro, 0)
      apoio.scale.setScalar(escala)
      apoio.updateMatrix()
      malha.current.setMatrixAt(i, apoio.matrix)
      if (cores) cor.set(cores[Math.floor(sorteio(n + 0.9) * cores.length)])
      else cor.setScalar(0.85 + sorteio(n + 0.9) * 0.3)
      malha.current.setColorAt(i, cor)
    })
    malha.current.instanceMatrix.needsUpdate = true
    malha.current.instanceColor.needsUpdate = true
    malha.current.computeBoundingSphere()
  }, [lugares, altura, cores])
  return (
    <instancedMesh ref={malha} args={[geometria, undefined, lugares.length]} receiveShadow>
      <meshLambertMaterial vertexColors={comVertices} />
    </instancedMesh>
  )
}

const PETALAS = ['#ffffff', '#fff1a8', '#f3b0c8', '#c9b4f0']
const MIOLO = ['#e8a91c']

export default function Tufos() {
  const geometrias = useMemo(
    () => ({
      tufo: criarTufo(),
      flor: new CircleGeometry(0.032, 6).rotateX(-Math.PI / 2),
      miolo: new CircleGeometry(0.012, 6).rotateX(-Math.PI / 2),
    }),
    [],
  )
  useEffect(() => () => Object.values(geometrias).forEach((g) => g.dispose()), [geometrias])
  return (
    <>
      <Copias geometria={geometrias.tufo} lugares={TUFOS} comVertices />
      <Copias geometria={geometrias.flor} lugares={FLORES} altura={0.12} cores={PETALAS} />
      <Copias geometria={geometrias.miolo} lugares={FLORES} altura={0.124} cores={MIOLO} />
    </>
  )
}
