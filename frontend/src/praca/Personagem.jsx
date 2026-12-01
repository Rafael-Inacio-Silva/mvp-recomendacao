import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AnimationMixer } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { CORRIDA, VELOCIDADE } from './Jogador'
import { alturaDoChao } from './layout'
import {
  faseDoApoio,
  avancarFase,
  distanciaPorCiclo,
  pesosDaLocomocao,
  tempoDoClipe,
} from './vrm/locomocao'
import { alongarPassada } from './vrm/alongarPassada'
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

// Altura de todos os personagens, para a praça manter a mesma escala
const ALTURA = 1.62
// Preserva a relação entre quadril, joelhos e tornozelos do clipe.
const PASSO_LONGO = {
  leftUpperLeg: 1.19,
  rightUpperLeg: 1.19,
  leftUpperArm: 1.07,
  rightUpperArm: 1.07,
}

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
  clipes.andar = alongarPassada(
    clipes.andar,
    Object.fromEntries(
      Object.entries(PASSO_LONGO).map(([osso, fator]) => [
        vrm.humanoid.getNormalizedBoneNode(osso).name,
        fator,
      ]),
    ),
  )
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
  const estado = useRef({ fase: 0, anterior: null, piscar: 2, piscando: -1 })

  // Divide a velocidade desejada pelo alcance medido para evitar cadência excessiva.
  const andar = montagem.passada.andar
  const velocidadeBase = Math.min(VELOCIDADE, andar.distanciaPorCiclo * (128 / 120))
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.25)
    const { vrm, referencia, misturador, acoes, passada, tornozelo } = montagem
    const ponto = posicao.current
    ponto.velocidadeDeCaminhada = velocidadeBase > 0 ? velocidadeBase : VELOCIDADE
    const e = estado.current

    // A velocidade vem do quanto a personagem andou de fato, já com as colisões
    let medida = 0
    if (e.anterior && dt > 0)
      medida = Math.hypot(ponto.x - e.anterior.x, ponto.z - e.anterior.z) / dt
    const saltou = medida > SALTO
    if (saltou) {
      medida = 0
    }
    e.anterior = { x: ponto.x, z: ponto.z }
    const { correr } = passada
    const limite = ponto.velocidadeDeCaminhada
    const marcha = ponto.movimento === 'correr' ? medida : Math.min(medida, limite)
    const pesos = pesosDaLocomocao(marcha, limite, CORRIDA)
    const ciclo = distanciaPorCiclo(
      marcha,
      { ...andar, velocidade: limite },
      {
        ...correr,
        velocidade: CORRIDA,
      },
    )
    e.fase = avancarFase(e.fase, medida, ciclo, dt)
    acoes.andar.time = faseDoApoio(e.fase, andar) * andar.duracao
    acoes.correr.time = tempoDoClipe(e.fase, correr.deslocamento, correr.duracao)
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
