import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ATENDENTES, FACHADAS } from './layout'
import CantoDosPombos from './CantoDosPombos'
import Cenario from './Cenario'
import Ceu from './Ceu'
import Fachada from './Fachada'
import Jogador from './Jogador'
import Personagem from './Personagem'
import Totem from './Totem'
import Atendente from './Atendente'

export default function Cena({ placas, perfil, ...jogador }) {
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 70, near: 0.1, far: 130 }}>
      {/* A névoa tem a cor do horizonte do céu */}
      <color attach="background" args={['#e19f88']} />
      <fog attach="fog" args={['#e19f88', 38, 95]} />
      <hemisphereLight args={['#fff1dc', '#7a6a55', 1.5]} />
      <directionalLight
        position={[14, 22, 9]}
        color="#ffe2bd"
        intensity={1.7}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <Suspense fallback={null}>
        <Ceu />
      </Suspense>
      <Suspense fallback={null}>
        <Cenario />
      </Suspense>
      <Suspense fallback={null}>
        {FACHADAS.map((fachada) => (
          <Fachada key={fachada.id} fachada={fachada} placa={placas[fachada.id]} />
        ))}
        {FACHADAS.map((fachada) => (
          <Totem key={fachada.id} fachada={fachada} />
        ))}
      </Suspense>
      {/* Só depois da entrada, para não atrasar a abertura da praça */}
      {perfil && (
        <Suspense fallback={null}>
          {FACHADAS.filter(({ id }) => ATENDENTES[id]).map((fachada) => (
            <Atendente key={fachada.id} fachada={fachada} posicao={jogador.posicao} />
          ))}
        </Suspense>
      )}
      <CantoDosPombos posicao={jogador.posicao} />
      {/* O modelo só é baixado depois que a pessoa é escolhida */}
      {perfil && (
        <Suspense fallback={null}>
          <Personagem posicao={jogador.posicao} perfil={perfil} visivel={!jogador.foco} />
        </Suspense>
      )}
      <Jogador {...jogador} />
    </Canvas>
  )
}
