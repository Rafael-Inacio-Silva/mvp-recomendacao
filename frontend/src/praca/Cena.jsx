import React, { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { FACHADAS } from './layout'
import Cenario from './Cenario'
import Fachada from './Fachada'
import Jogador from './Jogador'

export default function Cena({ placas, ...jogador }) {
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 70, near: 0.1, far: 120 }}>
      <color attach="background" args={['#f3c9a0']} />
      <fog attach="fog" args={['#f3c9a0', 35, 90]} />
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
        <Cenario />
      </Suspense>
      {FACHADAS.map((fachada) => (
        <Fachada key={fachada.id} fachada={fachada} placa={placas[fachada.id]} />
      ))}
      <Jogador {...jogador} />
    </Canvas>
  )
}
