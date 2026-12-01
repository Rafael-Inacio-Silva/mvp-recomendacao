import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { alturaDoChao, atendente, ATENDENTES } from './layout'
import { normalizarAngulo } from './vrm/locomocao'
import { MAPA_UAL } from './vrm/mapaUal'
import { assentarPes, comVrm, medirTornozelo, piscar, prepararVrm } from './vrm/preparar'
import { reanimar } from './vrm/reanimar'

const ANIMACOES = '/modelos/personagens/animacoes.glb'
const ALTURA = 1.62
// A esta distância, a atendente se vira para quem chega
const ATENCAO = 3.5
const GRAVATA = '#26202a'

const montados = new WeakMap()

function montar(gltf, animacoes) {
  if (montados.has(gltf)) return montados.get(gltf)
  const { vrm, referencia } = prepararVrm(gltf, ALTURA)
  // O laço do uniforme vira uma gravata escura
  vrm.scene.traverse((objeto) => {
    if (!objeto.isMesh) return
    for (const material of [objeto.material].flat()) {
      if (!material.name.includes('Accessory')) continue
      material.color?.set(GRAVATA)
      material.shadeColorFactor?.set(GRAVATA)
    }
  })
  const tornozelo = medirTornozelo(vrm, referencia)

  const parada = reanimar({
    origem: animacoes.scene,
    clipe: animacoes.animations.find((c) => c.name === 'Idle_Loop'),
    mapa: MAPA_UAL,
    pose: animacoes.animations.find((c) => c.name === 'A_TPose'),
    vrm,
    nome: 'parada',
  })
  const misturador = new AnimationMixer(vrm.scene)
  misturador.clipAction(parada).play()
  misturador.update(0)
  vrm.update(0)
  vrm.springBoneManager?.reset()
  const montagem = { vrm, referencia, misturador, tornozelo }
  montados.set(gltf, montagem)
  return montagem
}

export default function Atendente({ fachada, posicao }) {
  // O endereço próprio dá à atendente uma cópia do modelo, separada da de quem joga
  const arquivo = '/modelos/personagens/vroid/' + ATENDENTES[fachada.id].modelo + '.vrm?atendente'
  const gltf = useLoader(GLTFLoader, arquivo, comVrm)
  const animacoes = useLoader(GLTFLoader, ANIMACOES)
  const montagem = useMemo(() => montar(gltf, animacoes), [gltf, animacoes])
  const lugar = useMemo(() => atendente(fachada), [fachada])
  const piso = alturaDoChao(lugar.x, lugar.z)
  const estado = useRef({ giro: lugar.giro, piscar: 1.5, piscando: -1 })

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const { vrm, referencia, misturador, tornozelo } = montagem
    const e = estado.current
    const dx = posicao.current.x - lugar.x
    const dz = posicao.current.z - lugar.z
    const alvo = Math.hypot(dx, dz) < ATENCAO ? Math.atan2(dx, dz) : lugar.giro
    e.giro += normalizarAngulo(alvo - e.giro) * Math.min(1, dt * 4)
    referencia.position.set(lugar.x, piso, lugar.z)
    referencia.rotation.y = e.giro
    piscar(vrm, e, dt)
    misturador.update(dt)
    assentarPes(vrm, referencia, tornozelo)
    vrm.update(dt)
  })

  return <primitive object={montagem.referencia} />
}
