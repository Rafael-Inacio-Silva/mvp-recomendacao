import React, { useEffect, useMemo } from 'react'
import { ExtrudeGeometry, Path, Shape, Vector2 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { CONTORNO, VAOS } from './bancoLateral'
import { BANCO } from './layout'
import { useTexturaRepetida } from './texturas'

const ESPESSURA = 0.05
const CHANFRO = 0.012
// As laterais ficam um pouco para dentro das pontas das ripas
const AFASTAMENTO = BANCO.comprimento / 2 - 0.12

// Ripas do assento: [x, y] do centro, da frente para trás
const ASSENTO = [-0.322, -0.209, -0.096, 0.017, 0.13].map((x) => [x, 0.473])
// Ripas do encosto: [x, y, inclinação], acompanhando a curva da lateral
const ENCOSTO = [
  [0.183, 0.601, -0.16],
  [0.201, 0.699, -0.21],
  [0.224, 0.797, -0.27],
  [0.253, 0.895, -0.36],
]

function criarLateral() {
  const pontos = (lista) => lista.map(([x, y]) => new Vector2(x, y))
  const forma = new Shape(pontos(CONTORNO))
  forma.holes = VAOS.map((vao) => new Path(pontos(vao)))
  const geometria = new ExtrudeGeometry(forma, {
    depth: ESPESSURA,
    bevelThickness: CHANFRO,
    bevelSize: 0.004,
    bevelOffset: -0.004,
    bevelSegments: 2,
  })
  geometria.translate(0, 0, -ESPESSURA / 2)
  return geometria
}

// Ripa com cantos arredondados; os veios acompanham o comprimento, em metros
function criarRipa(largura, altura, indice) {
  const geometria = new RoundedBoxGeometry(largura, altura, BANCO.comprimento, 2, 0.009)
  const { position, normal, uv } = geometria.attributes
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const topo = Math.abs(normal.getZ(i)) > 0.9
    const u = topo ? x : position.getZ(i)
    const v = topo ? y : x + y
    // Cada ripa começa em um ponto diferente da textura
    uv.setXY(i, u + indice * 0.37, v + indice * 0.13)
  }
  return geometria
}

export default function Banco({ x, z }) {
  const madeira = useTexturaRepetida('madeira', 1.4)
  const lateral = useMemo(criarLateral, [])
  const ripas = useMemo(
    () => [
      ...ASSENTO.map(([px, py], i) => ({
        posicao: [px, py, 0],
        giro: 0,
        geometria: criarRipa(0.098, 0.032, i),
      })),
      ...ENCOSTO.map(([px, py, giro], i) => ({
        posicao: [px, py, 0],
        giro,
        geometria: criarRipa(0.03, 0.084, i + ASSENTO.length),
      })),
    ],
    [],
  )
  useEffect(
    () => () => {
      lateral.dispose()
      ripas.forEach((ripa) => ripa.geometria.dispose())
    },
    [lateral, ripas],
  )

  // O desenho tem a frente no x negativo; o banco da esquerda é virado para olhar a fonte
  return (
    <group position={[x, 0, z]} rotation={[0, x < 0 ? Math.PI : 0, 0]}>
      {[-AFASTAMENTO, AFASTAMENTO].map((dz) => (
        <mesh key={dz} geometry={lateral} position={[0, 0, dz]} castShadow receiveShadow>
          <meshStandardMaterial color="#25302b" metalness={0.35} roughness={0.55} />
        </mesh>
      ))}
      {ripas.map((ripa, i) => (
        <mesh
          key={i}
          geometry={ripa.geometria}
          position={ripa.posicao}
          rotation={[0, 0, ripa.giro]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial {...madeira} metalness={0} roughness={0.65} />
        </mesh>
      ))}
    </group>
  )
}
