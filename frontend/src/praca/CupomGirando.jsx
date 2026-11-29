import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ExtrudeGeometry, Shape } from 'three'
import { useTextura } from './textura'

const SERIF = '"Merriweather", Georgia, serif'
const SANS = '"Montserrat Variable", Arial, sans-serif'
const LARGURA = 2.6
const ALTURA = LARGURA / 2
// Mais fino que as moedas das lojas, que têm 0,16 m
const ESPESSURA = 0.09
const PICOTE = 0.13

// Contorno do bilhete: um retângulo com meia-lua recortada em cada lado
function criarCorpo() {
  const [x, y] = [LARGURA / 2, ALTURA / 2]
  const forma = new Shape()
  forma.moveTo(-x, -y)
  forma.lineTo(x, -y)
  forma.absarc(x, 0, PICOTE, -Math.PI / 2, Math.PI / 2, true)
  forma.lineTo(x, y)
  forma.lineTo(-x, y)
  forma.absarc(-x, 0, PICOTE, Math.PI / 2, -Math.PI / 2, true)
  const geometria = new ExtrudeGeometry(forma, { depth: ESPESSURA, bevelEnabled: false })
  geometria.translate(0, 0, -ESPESSURA / 2)
  return geometria
}

// Nome do clube escrito na área lisa do bilhete, antes do picote do canhoto
export function useFaceDoCupom(imagem, selo = '') {
  return useTextura(
    768,
    384,
    (ctx, l, a) => {
      ctx.drawImage(imagem.image, 0, 0, l, a)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#0b3d2a'
      ctx.font = '600 62px ' + SERIF
      ctx.fillText('Clube FoodVille', l * 0.39, a * 0.49, l * 0.62)
      ctx.font = '700 36px ' + SANS
      ctx.fillText('CUPONS', l * 0.39, a * 0.66, l * 0.6)
      if (selo) {
        ctx.fillStyle = '#9c2f1c'
        ctx.font = '700 32px ' + SANS
        ctx.fillText(selo, l * 0.39, a * 0.81, l * 0.6)
      }
    },
    selo,
  )
}

// Bilhete dourado com o nome do clube, girando sobre a loja no lugar da moeda
export default function CupomGirando({ imagem, destaque, selo, posicao, fase }) {
  const grupo = useRef(null)
  const parado = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const corpo = useMemo(criarCorpo, [])
  useEffect(() => () => corpo.dispose(), [corpo])
  const face = useFaceDoCupom(imagem, destaque ? selo : '')

  useFrame(({ clock }) => {
    if (parado) return
    grupo.current.rotation.y = clock.elapsedTime * 1.1 + fase
    grupo.current.position.y = posicao[1] + Math.sin(clock.elapsedTime * 1.6 + fase) * 0.09
  })

  // Dois planos de costas um para o outro, para o texto nunca aparecer espelhado
  return (
    <group ref={grupo} position={posicao}>
      <mesh geometry={corpo} castShadow>
        <meshStandardMaterial
          color="#e0a82c"
          emissive="#7a5200"
          emissiveIntensity={0.35}
          metalness={0.35}
          roughness={0.4}
        />
      </mesh>
      {[0, Math.PI].map((giro) => (
        <group key={giro} rotation={[0, giro, 0]}>
          <mesh position={[0, 0, ESPESSURA / 2 + 0.004]}>
            <planeGeometry args={[LARGURA, ALTURA]} />
            <meshBasicMaterial map={face} alphaTest={0.5} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
