import { useEffect, useMemo } from 'react'
import { useLoader, useThree } from '@react-three/fiber'
import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'

// Cor e mapa normal de public/texturas/<nome>.webp, repetidos o número de vezes pedido
export function useTexturaRepetida(nome, repeticoes) {
  const originais = useLoader(TextureLoader, [
    '/texturas/' + nome + '.webp',
    '/texturas/' + nome + '-relevo.webp',
  ])
  const nitidez = useThree((estado) => estado.gl.capabilities.getMaxAnisotropy())
  const texturas = useMemo(
    () =>
      originais.map((original, i) => {
        // Cada superfície tem a própria cópia, porque a repetição muda de uma para outra
        const textura = original.clone()
        textura.wrapS = textura.wrapT = RepeatWrapping
        textura.repeat.setScalar(repeticoes)
        textura.anisotropy = nitidez
        if (i === 0) textura.colorSpace = SRGBColorSpace
        textura.needsUpdate = true
        return textura
      }),
    [originais, repeticoes, nitidez],
  )
  useEffect(() => () => texturas.forEach((t) => t.dispose()), [texturas])
  return { map: texturas[0], normalMap: texturas[1] }
}
