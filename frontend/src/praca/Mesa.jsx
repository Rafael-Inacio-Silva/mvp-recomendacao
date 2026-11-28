import React, { useEffect, useMemo } from 'react'
import { ExtrudeGeometry, Shape, Vector2 } from 'three'
import { extrudar, FERRO } from './ferro'
import { BANQUINHO, MESA } from './pernas'
import { useTexturaRepetida } from './texturas'

const TAMPO = { raio: 0.66, topo: 0.775, espessura: 0.04, ripas: 9, fresta: 0.012 }
const ASSENTO = { raio: 0.23, topo: 0.51, espessura: 0.04 }
// Os banquinhos ficam em volta da mesa; as pernas dela, entre eles
const VOLTA = [0, 1, 2].map((i) => (i * Math.PI * 2) / 3)
const DISTANCIA = 0.95

// Tampo redondo de ripas: cada uma é uma fatia do círculo
function criarRipa(indice) {
  const passo = (TAMPO.raio * 2) / TAMPO.ripas
  const inicio = -TAMPO.raio + indice * passo + TAMPO.fresta / 2
  const fim = inicio + passo - TAMPO.fresta
  const meia = (x) => Math.sqrt(Math.max(TAMPO.raio ** 2 - x * x, 0))
  const xs = Array.from({ length: 9 }, (_, i) => inicio + ((fim - inicio) * i) / 8)
  const forma = new Shape([
    ...xs.map((x) => new Vector2(x, -meia(x))),
    ...[...xs].reverse().map((x) => new Vector2(x, meia(x))),
  ])
  const geometria = new ExtrudeGeometry(forma, { depth: TAMPO.espessura, bevelEnabled: false })
  geometria.rotateX(Math.PI / 2)
  const posicao = geometria.getAttribute('position')
  const uv = geometria.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    // Os veios acompanham o comprimento da ripa
    uv.setXY(i, posicao.getZ(i) + indice * 0.37, posicao.getX(i) + posicao.getY(i) + indice * 0.13)
  }
  return geometria
}

function Madeira({ textura }) {
  return <meshStandardMaterial {...textura} metalness={0} roughness={0.65} />
}

// Pernas iguais giradas em volta do eixo central
function Pernas({ geometria, angulos, altura, raio }) {
  return (
    <>
      {angulos.map((angulo) => (
        <mesh key={angulo} geometry={geometria} rotation={[0, angulo, 0]} castShadow receiveShadow>
          <meshStandardMaterial {...FERRO} />
        </mesh>
      ))}
      <mesh position={[0, altura / 2, 0]} castShadow>
        <cylinderGeometry args={[raio, raio, altura, 10]} />
        <meshStandardMaterial {...FERRO} />
      </mesh>
    </>
  )
}

function Aro({ raio, altura, tubo }) {
  return (
    <mesh position={[0, altura, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
      <torusGeometry args={[raio, tubo, 8, 64]} />
      <meshStandardMaterial {...FERRO} />
    </mesh>
  )
}

export default function Mesa({ x, z }) {
  const madeira = useTexturaRepetida('madeira', 1.4)
  const geometrias = useMemo(
    () => ({
      pernaDaMesa: extrudar(MESA.contorno, MESA.vaos, 0.026, 0.007),
      pernaDoBanquinho: extrudar(BANQUINHO.contorno, BANQUINHO.vaos, 0.018, 0.005),
      ripas: Array.from({ length: TAMPO.ripas }, (_, i) => criarRipa(i)),
    }),
    [],
  )
  useEffect(
    () => () => {
      geometrias.pernaDaMesa.dispose()
      geometrias.pernaDoBanquinho.dispose()
      geometrias.ripas.forEach((ripa) => ripa.dispose())
    },
    [geometrias],
  )
  const baseDoTampo = TAMPO.topo - TAMPO.espessura

  return (
    <group position={[x, 0, z]}>
      <Pernas
        geometria={geometrias.pernaDaMesa}
        angulos={VOLTA.map((a) => a + Math.PI / 3)}
        altura={baseDoTampo}
        raio={0.032}
      />
      {geometrias.ripas.map((ripa, i) => (
        <mesh key={i} geometry={ripa} position={[0, TAMPO.topo, 0]} castShadow receiveShadow>
          <Madeira textura={madeira} />
        </mesh>
      ))}
      <Aro raio={TAMPO.raio + 0.008} altura={TAMPO.topo - TAMPO.espessura / 2} tubo={0.022} />
      {VOLTA.map((angulo) => (
        <group
          key={angulo}
          position={[Math.cos(angulo) * DISTANCIA, 0, Math.sin(angulo) * DISTANCIA]}
        >
          <Pernas
            geometria={geometrias.pernaDoBanquinho}
            angulos={VOLTA}
            altura={ASSENTO.topo - ASSENTO.espessura}
            raio={0.018}
          />
          <mesh position={[0, ASSENTO.topo - ASSENTO.espessura / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[ASSENTO.raio, ASSENTO.raio, ASSENTO.espessura, 40]} />
            <Madeira textura={madeira} />
          </mesh>
          <Aro
            raio={ASSENTO.raio + 0.004}
            altura={ASSENTO.topo - ASSENTO.espessura / 2}
            tubo={0.014}
          />
        </group>
      ))}
    </group>
  )
}
