import React, { useEffect, useMemo } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'

const ARQUIVOS = ['/texturas/gramado.webp', '/texturas/gramado-relevo.webp']
// Lado, em metros, coberto por uma repetição da textura
const LADO = 2

// Material do gramado para uma superfície quadrada com o lado informado
export default function MaterialDoGramado({ tamanho }) {
  const originais = useLoader(TextureLoader, ARQUIVOS)
  const nitidez = useThree((estado) => estado.gl.capabilities.getMaxAnisotropy())
  const [cor, relevo] = useMemo(
    () =>
      originais.map((original, i) => {
        // Cada superfície tem a própria cópia, porque a repetição depende do tamanho
        const textura = original.clone()
        textura.wrapS = textura.wrapT = RepeatWrapping
        textura.repeat.setScalar(tamanho / LADO)
        textura.anisotropy = nitidez
        if (i === 0) textura.colorSpace = SRGBColorSpace
        textura.needsUpdate = true
        return textura
      }),
    [originais, tamanho, nitidez],
  )
  useEffect(
    () => () => {
      cor.dispose()
      relevo.dispose()
    },
    [cor, relevo],
  )
  return <meshStandardMaterial map={cor} normalMap={relevo} metalness={0} roughness={1} />
}
