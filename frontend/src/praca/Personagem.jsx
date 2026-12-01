import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { VELOCIDADE } from './Jogador'
import { alturaDoChao } from './layout'
import {
  aproximarVelocidade,
  avancarFase,
  distanciaPorCiclo,
  pesosDaLocomocao,
  tempoDoClipe,
} from './vrm/locomocao'
import { MAPA_UAL } from './vrm/mapaUal'
import { medirPassada } from './vrm/medirPassada'
import { assentarPes, comVrm, medirTornozelo, piscar, prepararVrm } from './vrm/preparar'
import { reanimar } from './vrm/reanimar'

// Personagens VRoid (CC0), um por perfil, e as animações CC0 da Universal Animation Library
const MODELOS = {
  fiel: 'fiel',
  explorador: 'explorador',
  cliente_mexicano: 'cliente_mexicano',
  cliente_indiano: 'cliente_indiano',
  visitante: 'visitante',
}
const arquivoDe = (perfil) =>
  '/modelos/personagens/vroid/' + (MODELOS[perfil] || 'visitante') + '.vrm'
const ANIMACOES = '/modelos/personagens/animacoes.glb'
const CLIPES = { parado: 'Idle_Loop', andar: 'Walk_Loop', correr: 'Jog_Fwd_Loop' }
// Acima disso, a mudança de lugar foi um salto, não um passo
const SALTO = 15
const ACELERACAO = 9
const FRENAGEM = 12

// Altura de todos os personagens, para a praça manter a mesma escala
const ALTURA = 1.62

// Cada modelo carregado é preparado uma vez só, mesmo que o componente monte de novo
const montados = new WeakMap()

function montar(gltf, animacoes) {
  if (montados.has(gltf)) return montados.get(gltf)
  const { vrm, referencia } = prepararVrm(gltf, ALTURA)
  const tornozelo = medirTornozelo(vrm, referencia)
  const clipes = {}
  for (const [estado, nome] of Object.entries(CLIPES)) {
    const clipe = animacoes.animations.find((c) => c.name === nome)
    clipes[estado] = reanimar({
      origem: animacoes.scene,
      clipe,
      mapa: MAPA_UAL,
      pose: animacoes.animations.find((c) => c.name === 'A_TPose'),
      vrm,
      nome: estado,
    })
  }
  // Velocidade natural e distância por ciclo de cada clipe, medidas no próprio modelo
  const passada = {
    andar: medirPassada(vrm, clipes.andar, referencia),
    correr: medirPassada(vrm, clipes.correr, referencia),
  }

  const misturador = new AnimationMixer(vrm.scene)
  const acoes = {}
  for (const [estado, clipe] of Object.entries(clipes)) {
    const acao = misturador.clipAction(clipe)
    acao.setEffectiveWeight(estado === 'parado' ? 1 : 0)
    // Andar e correr seguem a fase do passo, não o relógio
    if (estado !== 'parado') acao.timeScale = 0
    acao.play()
    acoes[estado] = acao
  }
  misturador.update(0)
  vrm.update(0)
  vrm.springBoneManager?.reset()
  const montagem = { vrm, referencia, misturador, acoes, passada, tornozelo }
  montados.set(gltf, montagem)
  return montagem
}

export default function Personagem({ posicao, perfil, visivel }) {
  const gltf = useLoader(GLTFLoader, arquivoDe(perfil), comVrm)
  const animacoes = useLoader(GLTFLoader, ANIMACOES)
  const montagem = useMemo(() => montar(gltf, animacoes), [gltf, animacoes])
  const estado = useRef({ fase: 0, velocidade: 0, anterior: null, piscar: 2, piscando: -1 })

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const { vrm, referencia, misturador, acoes, passada, tornozelo } = montagem
    const ponto = posicao.current
    const e = estado.current

    // A velocidade vem do quanto a personagem andou de fato, já com as colisões
    let medida = 0
    if (e.anterior && dt > 0)
      medida = Math.hypot(ponto.x - e.anterior.x, ponto.z - e.anterior.z) / dt
    const saltou = medida > SALTO
    if (saltou) {
      medida = 0
      e.velocidade = 0
    }
    e.anterior = { x: ponto.x, z: ponto.z }
    e.velocidade = aproximarVelocidade(e.velocidade, medida, ACELERACAO, FRENAGEM, dt)

    const { correr } = passada
    // Até a velocidade de caminhada vale só o passo de andar, em ritmo mais rápido
    const andar = { ...passada.andar, velocidade: Math.max(passada.andar.velocidade, VELOCIDADE) }
    e.fase = avancarFase(e.fase, e.velocidade, distanciaPorCiclo(e.velocidade, andar, correr), dt)
    acoes.andar.time = tempoDoClipe(e.fase, andar.deslocamento, andar.duracao)
    acoes.correr.time = tempoDoClipe(e.fase, correr.deslocamento, correr.duracao)
    const pesos = pesosDaLocomocao(e.velocidade, andar.velocidade, correr.velocidade)
    for (const nome of Object.keys(acoes)) acoes[nome].setEffectiveWeight(pesos[nome])

    // Sobe no degrau das portas aos poucos, sem salto
    const piso = alturaDoChao(ponto.x, ponto.z)
    const y = referencia.position.y
    referencia.position.set(ponto.x, y + (piso - y) * Math.min(1, dt * 14), ponto.z)
    // O modelo olha para +z; quem anda com giro 0 vai para -z
    referencia.rotation.y = (ponto.rumo ?? ponto.giro) + Math.PI

    piscar(vrm, e, dt)

    misturador.update(dt)
    assentarPes(vrm, referencia, tornozelo)
    if (saltou) vrm.springBoneManager?.reset()
    vrm.update(dt)
  })

  return <primitive object={montagem.referencia} visible={visivel} />
}
