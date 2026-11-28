import React, { useEffect, useMemo } from 'react'
import { Color, LatheGeometry, Vector2 } from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { PERFIL } from './fontePerfil'
import { FONTE } from './layout'
import { useTexturaRepetida } from './texturas'
import Agua from './Agua'
import { BACIA, COLUNA, TACAS } from './fonteMedidas'

// Tons aplicados à pedra, para combinar com o creme do friso
const CREME = new Color().setRGB(1.2, 1.1, 0.92)
const CREME_ESCURO = new Color().setRGB(0.88, 0.8, 0.68)

// Dois degraus redondos; o maior termina no limite da colisão
const DEGRAUS = [
  [FONTE.raio, 0],
  [FONTE.raio, 0.08],
  [FONTE.raio - 0.03, 0.1],
  [2.56, 0.1],
  [2.56, 0.17],
  [2.53, 0.19],
  [0, 0.19],
]

// Parede da bacia: rodapé, borda com molduras, lado de dentro e fundo
const PAREDE = [
  [2.38, 0.19],
  [2.38, 0.28],
  [2.3, 0.3],
  [2.24, BACIA.friso.base],
  [BACIA.friso.raio - 0.008, BACIA.friso.base],
  [BACIA.friso.raio - 0.008, BACIA.friso.topo],
  [2.3, 0.8],
  [2.34, 0.83],
  [2.41, 0.86],
  [2.41, 0.93],
  [2.36, 0.96],
  [2.04, 0.96],
  [BACIA.interno, 0.93],
  [BACIA.interno, 0.34],
  [0, 0.34],
]

// Gira o perfil em volta do eixo; a textura é medida em metros ao longo dele
function tornear(perfil, lados, voltas, giro = 0) {
  const pontos = perfil.map(([r, y]) => new Vector2(r, y))
  const lisa = new LatheGeometry(pontos, lados, giro)
  const percurso = [0]
  for (let j = 1; j < pontos.length; j++) {
    percurso.push(percurso[j - 1] + pontos[j].distanceTo(pontos[j - 1]))
  }
  const uv = lisa.getAttribute('uv')
  for (let i = 0; i <= lados; i++) {
    for (let j = 0; j < pontos.length; j++) {
      uv.setXY(i * pontos.length + j, (i / lados) * voltas, percurso[j])
    }
  }
  // Mantém as quinas das molduras e do octógono marcadas
  const marcada = toCreasedNormals(lisa, Math.PI / 5)
  lisa.dispose()
  return marcada
}

function Pedra({ textura, tom = CREME }) {
  return <meshStandardMaterial {...textura} color={tom} metalness={0} roughness={0.85} />
}

export default function Fonte() {
  // As coordenadas das peças torneadas estão em metros: uma repetição da pedra por metro
  const pedra = useTexturaRepetida('pedra', 1)
  // Uma imagem do friso em cada uma das oito faces
  const friso = useTexturaRepetida('friso', 1)
  const geometrias = useMemo(
    () => ({
      degraus: tornear(DEGRAUS, 96, 16),
      parede: tornear(PAREDE, 8, 14, BACIA.giro),
      coluna: tornear(PERFIL, 48, 4),
    }),
    [],
  )
  useEffect(() => () => Object.values(geometrias).forEach((g) => g.dispose()), [geometrias])
  const faces = useMemo(() => {
    const copias = {}
    for (const nome of ['map', 'normalMap']) {
      copias[nome] = friso[nome].clone()
      copias[nome].repeat.set(8, 1)
      copias[nome].needsUpdate = true
    }
    return copias
  }, [friso])
  useEffect(() => () => Object.values(faces).forEach((t) => t.dispose()), [faces])
  const alturaDoFriso = BACIA.friso.topo - BACIA.friso.base

  return (
    <>
      <mesh geometry={geometrias.degraus} castShadow receiveShadow>
        <Pedra textura={pedra} tom={CREME_ESCURO} />
      </mesh>
      <mesh geometry={geometrias.parede} castShadow receiveShadow>
        <Pedra textura={pedra} />
      </mesh>
      <mesh position={[0, BACIA.friso.base + alturaDoFriso / 2, 0]} receiveShadow>
        <cylinderGeometry
          args={[BACIA.friso.raio, BACIA.friso.raio, alturaDoFriso, 8, 1, true, BACIA.giro]}
        />
        <meshStandardMaterial {...faces} metalness={0} roughness={0.85} flatShading />
      </mesh>
      <mesh geometry={geometrias.coluna} position={[0, COLUNA.base, 0]} castShadow receiveShadow>
        <Pedra textura={pedra} />
      </mesh>
      {/* Lábio das duas taças, que segura a água */}
      {TACAS.map(({ altura, labio, tubo }) => (
        <mesh key={altura} position={[0, altura, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[labio, tubo, 8, 64]} />
          <Pedra textura={pedra} />
        </mesh>
      ))}
      <Agua />
    </>
  )
}
