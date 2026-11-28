import React from 'react'
import { FACHADA } from './layout'
import Letreiro from './Letreiro'
import Mexicano from './Mexicano'
import Moeda from './Moeda'

function Bloco({ posicao, tamanho, cor, brilho = 0 }) {
  return (
    <mesh position={posicao} castShadow receiveShadow>
      <boxGeometry args={tamanho} />
      <meshStandardMaterial color={cor} emissive={cor} emissiveIntensity={brilho} flatShading />
    </mesh>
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

function Generica({ fachada, placa }) {
  const { largura, altura, profundidade } = FACHADA
  const { cores } = fachada
  const frente = profundidade / 2
  const vidro = fachada.id === 'shopping' ? '#9fd3e6' : '#ffd99a'
  return (
    <>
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
      <Letreiro fachada={fachada} posicao={[0, 4.35, frente + 0.06]} />
      <Moeda {...placa} altura={altura + 1.6} frente={frente - 0.4} fase={fachada.giro} />
    </>
  )
}

// Posiciona a fachada no seu lado da praça; a frente local aponta para o centro
export default function Fachada({ fachada, placa }) {
  const { distancia } = FACHADA
  const Predio = fachada.id === 'mexicano' ? Mexicano : Generica
  return (
    <group
      position={[fachada.eixo[0] * distancia, 0, fachada.eixo[1] * distancia]}
      rotation={[0, fachada.giro, 0]}
    >
      <Predio fachada={fachada} placa={placa} />
    </group>
  )
}
