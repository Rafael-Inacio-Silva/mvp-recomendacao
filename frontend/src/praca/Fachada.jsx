import React from 'react'
import { FACHADA } from './layout'
import { useTextura } from './textura'

const SERIF = '"DM Serif Text", Georgia, serif'
const SANS = '"DM Sans Variable", Arial, sans-serif'

function Bloco({ posicao, tamanho, cor, brilho = 0 }) {
  return (
    <mesh position={posicao} castShadow receiveShadow>
      <boxGeometry args={tamanho} />
      <meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={brilho} flatShading />
    </mesh>
  )
}

// Letreiro com o nome, preso à parede
function Letreiro({ fachada }) {
  const textura = useTextura(
    1024,
    192,
    (ctx, l, a) => {
      ctx.fillStyle = fachada.cores.faixa
      ctx.fillRect(0, 0, l, a)
      ctx.textAlign = 'center'
      ctx.fillStyle = fachada.cores.detalhe
      ctx.font = '92px ' + SERIF
      ctx.fillText(fachada.nome, l / 2, 104, l - 40)
      ctx.font = '600 42px ' + SANS
      ctx.fillText(fachada.subtitulo, l / 2, 163, l - 40)
    },
    fachada.id,
  )
  return (
    <mesh position={[0, 4.35, FACHADA.profundidade / 2 + 0.06]}>
      <planeGeometry args={[7.2, 1.35]} />
      <meshBasicMaterial map={textura} toneMapped={false} />
    </mesh>
  )
}

// Placa sobre o telhado: estrela, nota e selo de cupom
function Placa({ nota, detalhe, selo, destaque }) {
  const textura = useTextura(
    768,
    192,
    (ctx, l, a) => {
      ctx.fillStyle = '#fffcf6'
      ctx.beginPath()
      ctx.roundRect(4, 4, l - 8, a - 8, 44)
      ctx.fill()
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#e8a317'
      ctx.font = '88px ' + SANS
      ctx.fillText('★', 40, a / 2 + 4)
      ctx.fillStyle = '#193b29'
      ctx.font = (nota.length > 4 ? '600 44px ' : '600 82px ') + SANS
      ctx.fillText(nota, 140, detalhe ? 76 : a / 2 + 4, 300)
      if (detalhe) {
        ctx.fillStyle = '#61695e'
        ctx.font = '600 34px ' + SANS
        ctx.fillText(detalhe, 140, 140, 300)
      }
      ctx.fillStyle = destaque ? '#ac4021' : '#ece6d8'
      ctx.beginPath()
      ctx.roundRect(470, 46, 258, 100, 22)
      ctx.fill()
      // Recortes laterais para o selo parecer um cupom
      ctx.fillStyle = '#fffcf6'
      for (const x of [470, 728]) {
        ctx.beginPath()
        ctx.arc(x, a / 2, 16, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.textAlign = 'center'
      ctx.fillStyle = destaque ? '#ffffff' : '#61695e'
      ctx.font = '600 36px ' + SANS
      ctx.fillText(selo, 599, a / 2 + 2, 205)
    },
    [nota, detalhe, selo, destaque].join('|'),
  )
  return (
    <group position={[0, FACHADA.altura + 1.45, FACHADA.profundidade / 2 - 0.4]}>
      <Bloco posicao={[-1.8, -0.95, -0.08]} tamanho={[0.12, 0.7, 0.12]} cor="#3b3f3a" />
      <Bloco posicao={[1.8, -0.95, -0.08]} tamanho={[0.12, 0.7, 0.12]} cor="#3b3f3a" />
      <mesh>
        <planeGeometry args={[5.8, 1.45]} />
        <meshBasicMaterial map={textura} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}

// Toldo em listras
function Toldo({ cores, largura }) {
  const listras = 12
  const passo = largura / listras
  return (
    <group position={[0, 3.25, FACHADA.profundidade / 2 + 0.5]} rotation={[0.28, 0, 0]}>
      {Array.from({ length: listras }, (_, i) => (
        <Bloco
          key={i}
          posicao={[-largura / 2 + passo * (i + 0.5), 0, 0]}
          tamanho={[passo, 0.12, 1.2]}
          cor={i % 2 ? cores.faixa : cores.toldo}
        />
      ))}
    </group>
  )
}

export default function Fachada({ fachada, placa }) {
  const { largura, altura, profundidade, distancia } = FACHADA
  const { cores } = fachada
  const frente = profundidade / 2
  const vidro = fachada.id === 'shopping' ? '#9fd3e6' : '#ffd99a'
  return (
    <group
      position={[fachada.eixo[0] * distancia, 0, fachada.eixo[1] * distancia]}
      rotation={[0, fachada.giro, 0]}
    >
      <Bloco
        posicao={[0, altura / 2, 0]}
        tamanho={[largura, altura, profundidade]}
        cor={cores.parede}
      />
      <Bloco
        posicao={[0, altura + 0.15, 0]}
        tamanho={[largura + 0.35, 0.3, profundidade + 0.35]}
        cor={cores.detalhe}
      />
      {/* Porta e vitrines */}
      <Bloco posicao={[0, 1.45, frente]} tamanho={[2.3, 2.9, 0.12]} cor={cores.detalhe} />
      <Bloco
        posicao={[-0.5, 1.35, frente + 0.05]}
        tamanho={[0.85, 2.5, 0.08]}
        cor={vidro}
        brilho={0.35}
      />
      <Bloco
        posicao={[0.5, 1.35, frente + 0.05]}
        tamanho={[0.85, 2.5, 0.08]}
        cor={vidro}
        brilho={0.35}
      />
      {[-3.9, 3.9].map((x) => (
        <group key={x}>
          <Bloco posicao={[x, 1.65, frente]} tamanho={[3.5, 2.2, 0.1]} cor={cores.detalhe} />
          <Bloco
            posicao={[x, 1.65, frente + 0.04]}
            tamanho={[3.2, 1.9, 0.08]}
            cor={vidro}
            brilho={0.3}
          />
          <Bloco
            posicao={[x, 1.65, frente + 0.09]}
            tamanho={[0.1, 1.9, 0.04]}
            cor={cores.detalhe}
          />
        </group>
      ))}
      <Toldo cores={cores} largura={largura - 1} />
      <Bloco posicao={[0, 0.06, frente + 0.7]} tamanho={[2.8, 0.12, 1.4]} cor="#b9ad99" />
      <Letreiro fachada={fachada} />
      <Placa {...placa} />
    </group>
  )
}
