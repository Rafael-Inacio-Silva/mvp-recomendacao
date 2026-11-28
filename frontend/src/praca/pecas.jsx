import React, { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { EquirectangularReflectionMapping, SRGBColorSpace, TextureLoader } from 'three'
import { FACHADA } from './layout'

// Peças usadas pelas quatro construções
export const FRENTE = FACHADA.profundidade / 2
export const FUNDO = -2.1
export const PAREDE = 0.35

export function Caixa({ posicao, tamanho, cor, giro, brilho = 0, metal = 0, aspereza = 0.8 }) {
  return (
    <mesh position={posicao} rotation={giro} castShadow receiveShadow>
      <boxGeometry args={tamanho} />
      <meshStandardMaterial
        color={cor}
        emissive={cor}
        emissiveIntensity={brilho}
        metalness={metal}
        roughness={aspereza}
      />
    </mesh>
  )
}

// Imagem usada uma vez, sem mapa de relevo
export function useImagem(endereco, mapeamento) {
  const original = useLoader(TextureLoader, endereco)
  const textura = useMemo(() => {
    const copia = original.clone()
    if (mapeamento) copia.mapping = mapeamento
    copia.colorSpace = SRGBColorSpace
    copia.anisotropy = 8
    copia.needsUpdate = true
    return copia
  }, [original, mapeamento])
  useEffect(() => () => textura.dispose(), [textura])
  return textura
}

// Cópia de cor e relevo com outra repetição ou outro deslocamento
export function useCopia(textura, [x, y], [dx, dy] = [0, 0]) {
  const copias = useMemo(() => {
    const novas = {}
    for (const nome of ['map', 'normalMap']) {
      novas[nome] = textura[nome].clone()
      novas[nome].repeat.set(x, y)
      novas[nome].offset.set(dx, dy)
      novas[nome].needsUpdate = true
    }
    return novas
  }, [textura, x, y, dx, dy])
  useEffect(() => () => Object.values(copias).forEach((t) => t.dispose()), [copias])
  return copias
}

export function useDescarte(geometrias) {
  useEffect(() => () => Object.values(geometrias).forEach((g) => g.dispose?.()), [geometrias])
}

// Reflexo do céu, usado nos vidros
export const useReflexoDoCeu = () =>
  useImagem('/texturas/ceu.webp', EquirectangularReflectionMapping)

export function Vidro({ reflexo, geometria, posicao, tamanho, forca = 0.16 }) {
  return (
    <mesh geometry={geometria} position={posicao}>
      {tamanho && <planeGeometry args={tamanho} />}
      <meshBasicMaterial envMap={reflexo} transparent opacity={forca} depthWrite={false} />
    </mesh>
  )
}

// Folhas abertas para dentro; a imagem é espelhada na direita, com as argolas no meio
export function PortaAberta({ textura, meia, altura, cor }) {
  const folha = meia - 0.04
  return [-1, 1].map((lado) => (
    <group
      key={lado}
      position={[lado * (meia - 0.02), 0, FRENTE - PAREDE + 0.04]}
      rotation={[0, -lado * 1.15, 0]}
    >
      <group position={[(-lado * folha) / 2, altura / 2, 0]} scale={[-lado, 1, 1]}>
        <mesh castShadow>
          <boxGeometry args={[folha, altura, 0.09]} />
          <meshStandardMaterial color={cor} />
        </mesh>
        {[1, -1].map((face) => (
          <mesh
            key={face}
            position={[0, 0, face * 0.047]}
            rotation={[0, face === 1 ? 0 : Math.PI, 0]}
          >
            <planeGeometry args={[folha, altura]} />
            <meshStandardMaterial {...textura} roughness={0.65} metalness={0} />
          </mesh>
        ))}
      </group>
    </group>
  ))
}

// Sala atrás da parede da frente: imagem ao fundo, piso e forro
export function Sala({ imagem, largura, forro, piso, teto, tom = '#e9dccb', recorte = 1 }) {
  const textura = useImagem(imagem)
  // Abaixo de 1, a imagem é cortada nas laterais
  textura.repeat.set(recorte, 1)
  textura.offset.set((1 - recorte) / 2, 0)
  const meio = (FRENTE + FUNDO) / 2
  return (
    <>
      <mesh position={[0, forro / 2, FUNDO + 0.12]}>
        <planeGeometry args={[largura, forro]} />
        <meshBasicMaterial map={textura} color={tom} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, meio]} receiveShadow>
        <planeGeometry args={[largura, FRENTE - FUNDO]} />
        <meshStandardMaterial color={piso} emissive={piso} emissiveIntensity={0.2} />
      </mesh>
      <Caixa
        posicao={[0, forro + 0.06, meio - 0.15]}
        tamanho={[largura, 0.12, FRENTE - FUNDO - 0.4]}
        cor={teto}
        brilho={0.15}
      />
    </>
  )
}

// Laterais e costas do prédio
export function Casca({ lado, costas, altura, children }) {
  return (
    <>
      {[-1, 1].map((sinal) => (
        <mesh
          key={sinal}
          geometry={lado}
          position={[
            sinal * (FACHADA.largura / 2 - PAREDE / 2),
            altura / 2,
            (FRENTE - PAREDE + FUNDO) / 2,
          ]}
          castShadow
          receiveShadow
        >
          {children}
        </mesh>
      ))}
      <mesh geometry={costas} position={[0, altura / 2, FUNDO]} castShadow>
        {children}
      </mesh>
    </>
  )
}

// Planta aparada em um vaso
export function Arbusto({ posicao, vaso, escala = 1 }) {
  return (
    <group position={posicao} scale={escala}>
      <mesh position={[0, 0.23, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.46, 20]} />
        <meshStandardMaterial color={vaso} roughness={0.6} />
      </mesh>
      {[
        [0.68, 0.28],
        [1.06, 0.22],
        [1.36, 0.15],
      ].map(([y, raio]) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <icosahedronGeometry args={[raio, 2]} />
          <meshStandardMaterial color="#3f6b2c" roughness={0.95} flatShading />
        </mesh>
      ))}
    </group>
  )
}
