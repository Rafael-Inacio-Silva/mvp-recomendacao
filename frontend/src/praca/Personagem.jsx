import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AnimationMixer, Box3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { alturaDoChao } from './layout'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

// Personagem CC0 do Quaternius, com o esqueleto e as animações no mesmo arquivo
const ARQUIVO = '/modelos/personagens/mulher.glb'
const ALTURA = 1.68
const CLIPES = {
  parado: { nome: 'Female_Idle', ritmo: 1 },
  andar: { nome: 'Female_Walk', ritmo: 1.8 },
  correr: { nome: 'Female_Run', ritmo: 1.2 },
}
const TRANSICAO = 0.25

export default function Personagem({ posicao, cor, visivel }) {
  const gltf = useLoader(GLTFLoader, ARQUIVO)
  const grupo = useRef(null)
  const atual = useRef('parado')

  // Cópia própria do modelo, para que outras pessoas possam usar o mesmo arquivo
  const { modelo, escala, camisa } = useMemo(() => {
    const modelo = clone(gltf.scene)
    let camisa = null
    modelo.traverse((objeto) => {
      if (!objeto.isMesh) return
      objeto.castShadow = true
      // A caixa do esqueleto parado não acompanha a animação
      objeto.frustumCulled = false
      if (objeto.material.name === 'Shirt') {
        objeto.material = objeto.material.clone()
        camisa = objeto.material
      }
    })
    modelo.updateMatrixWorld(true)
    const caixa = new Box3().setFromObject(modelo)
    return { modelo, escala: ALTURA / (caixa.max.y - caixa.min.y), camisa }
  }, [gltf])

  useEffect(() => {
    if (camisa && cor) camisa.color.set(cor)
  }, [camisa, cor])

  const { misturador, acoes } = useMemo(() => {
    const misturador = new AnimationMixer(modelo)
    const acoes = {}
    for (const [estado, { nome, ritmo }] of Object.entries(CLIPES)) {
      const clipe = gltf.animations.find((c) => c.name.endsWith(nome))
      acoes[estado] = misturador.clipAction(clipe).setEffectiveTimeScale(ritmo)
    }
    return { misturador, acoes }
  }, [gltf, modelo])

  useEffect(() => {
    acoes.parado.play()
    return () => misturador.stopAllAction()
  }, [acoes, misturador])

  useFrame((_, delta) => {
    const ponto = posicao.current
    // Sobe no degrau das portas aos poucos, sem salto
    const piso = alturaDoChao(ponto.x, ponto.z)
    const y = grupo.current.position.y
    grupo.current.position.set(ponto.x, y + (piso - y) * Math.min(1, delta * 14), ponto.z)
    // O modelo olha para +z; quem anda com giro 0 vai para -z
    grupo.current.rotation.y = (ponto.rumo ?? ponto.giro) + Math.PI

    const estado = ponto.movimento || 'parado'
    if (estado !== atual.current) {
      const anterior = acoes[atual.current]
      const proxima = acoes[estado]
      proxima.reset().play()
      anterior.crossFadeTo(proxima, TRANSICAO, false)
      atual.current = estado
    }
    misturador.update(Math.min(delta, 0.1))
  })

  return (
    <group ref={grupo} visible={visivel}>
      <primitive object={modelo} scale={escala} />
    </group>
  )
}
