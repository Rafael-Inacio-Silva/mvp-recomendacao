import React, { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { BackSide, RepeatWrapping, SphereGeometry, SRGBColorSpace, TextureLoader } from 'three'

const RAIO = 100
// Alturas, em radianos, cobertas pela imagem: um pouco abaixo do horizonte até perto do alto
const BAIXO = -0.06
const ALTO = 1.1

// Cúpula com o panorama; a imagem dá duas voltas e a cor do topo se estende até o alto
function criarCupula() {
  const geometria = new SphereGeometry(RAIO, 96, 48, 0, Math.PI * 2, 0, Math.PI * 0.56)
  const posicao = geometria.getAttribute('position')
  const uv = geometria.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    const altura = Math.asin(posicao.getY(i) / RAIO)
    uv.setXY(i, uv.getX(i) * 2, Math.min(Math.max((altura - BAIXO) / (ALTO - BAIXO), 0), 1))
  }
  return geometria
}

export default function Ceu() {
  const original = useLoader(TextureLoader, '/texturas/ceu.webp')
  const textura = useMemo(() => {
    const copia = original.clone()
    copia.wrapS = RepeatWrapping
    copia.colorSpace = SRGBColorSpace
    copia.needsUpdate = true
    return copia
  }, [original])
  const cupula = useMemo(criarCupula, [])
  useEffect(
    () => () => {
      textura.dispose()
      cupula.dispose()
    },
    [textura, cupula],
  )
  return (
    <mesh geometry={cupula} renderOrder={-1}>
      <meshBasicMaterial
        map={textura}
        side={BackSide}
        fog={false}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  )
}
