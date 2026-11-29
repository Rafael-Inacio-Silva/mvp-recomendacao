import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTextura } from './textura'

const SERIF = '"Merriweather", Georgia, serif'
const SANS = '"Montserrat Variable", Arial, sans-serif'

const OURO = {
  aro: '#e9b53c',
  claro: '#ffe9a3',
  medio: '#f2c44e',
  escuro: '#c98d1c',
  texto: '#4a2f05',
}
const VERDE = {
  aro: '#4f8f5b',
  claro: '#8fce91',
  medio: '#4f9a5e',
  escuro: '#2c6b3f',
  texto: '#ffffff',
}

// Desenho de uma face: brilho, friso interno e o texto
function useFace(tons, titulo, detalhe, estrela) {
  return useTextura(
    512,
    512,
    (ctx, l) => {
      const meio = l / 2
      const brilho = ctx.createRadialGradient(meio - 90, meio - 110, 20, meio, meio, meio)
      brilho.addColorStop(0, tons.claro)
      brilho.addColorStop(0.55, tons.medio)
      brilho.addColorStop(1, tons.escuro)
      ctx.fillStyle = brilho
      ctx.fillRect(0, 0, l, l)
      ctx.strokeStyle = tons.claro
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.arc(meio, meio, meio - 34, 0, Math.PI * 2)
      ctx.stroke()
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = tons.texto
      if (estrela) {
        ctx.font = '130px ' + SANS
        ctx.fillText('★', meio, 135)
      }
      const longo = titulo.length > 4
      ctx.font = (longo ? '600 88px ' : '150px ') + (longo ? SANS : SERIF)
      ctx.fillText(titulo, meio, estrela ? 290 : meio, l - 130)
      if (detalhe) {
        ctx.font = '600 46px ' + SANS
        ctx.fillText(detalhe, meio, 400, l - 190)
      }
    },
    [titulo, detalhe, estrela, tons.aro].join('|'),
  )
}

function Disco({ raio, tons, textura, posicao, fase, parado }) {
  const grupo = useRef(null)
  useFrame(({ clock }) => {
    if (parado) return
    grupo.current.rotation.y = clock.elapsedTime * 1.1 + fase
    grupo.current.position.y = posicao[1] + Math.sin(clock.elapsedTime * 1.6 + fase) * 0.09
  })
  const espessura = raio * 0.2
  const metal = (
    <meshStandardMaterial
      color={tons.aro}
      emissive={tons.escuro}
      emissiveIntensity={0.35}
      metalness={0.35}
      roughness={0.35}
      flatShading
    />
  )
  return (
    <group ref={grupo} position={posicao}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[raio, raio, espessura, 64, 1, true]} />
        {metal}
      </mesh>
      {/* Duas faces com o mesmo desenho, cada uma com seu aro */}
      {[1, -1].map((lado) => (
        <group key={lado} rotation={[0, lado === 1 ? 0 : Math.PI, 0]}>
          <mesh position={[0, 0, espessura / 2]}>
            <circleGeometry args={[raio, 64]} />
            <meshBasicMaterial map={textura} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, espessura / 2]}>
            <torusGeometry args={[raio - 0.03, raio * 0.07, 10, 64]} />
            {metal}
          </mesh>
        </group>
      ))}
    </group>
  )
}

// Moeda da nota sobre a loja; com cupom, aparece uma segunda moeda menor
export default function Moeda({ nota, detalhe, selo, destaque, altura, frente, fase }) {
  const parado = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const principal = useFace(OURO, nota, detalhe, nota !== 'Clube')
  const cupom = useFace(VERDE, destaque ? selo : '', '', false)
  return (
    <>
      <Disco
        raio={0.82}
        tons={OURO}
        textura={principal}
        posicao={[0, altura, frente]}
        fase={fase}
        parado={parado}
      />
      {destaque && (
        <Disco
          raio={0.48}
          tons={VERDE}
          textura={cupom}
          posicao={[1.55, altura - 0.3, frente]}
          fase={fase + 1.4}
          parado={parado}
        />
      )}
    </>
  )
}
