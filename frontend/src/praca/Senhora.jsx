import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AnimationMixer, Color, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { POMBOS, SENHORA } from './layout'
import { MAPA_UAL } from './vrm/mapaUal'
import { comVrm, piscar, prepararVrm } from './vrm/preparar'
import { reanimar } from './vrm/reanimar'

// Personagem VRoid de cabelo curto, grisalha e mais encorpada, sentada no banco
const ARQUIVO = '/modelos/personagens/vroid/senhora.vrm'
const ANIMACOES = '/modelos/personagens/animacoes.glb'
const ALTURA = 1.58
const LARGURA = 1.3
// Cor por parte do nome do material
const CORES = { HAIR: '#d8d4ce', Tops: '#8a76b8', Bottoms: '#4b3d35', Tie: '#cfa8c8' }
// Altura da articulação do quadril; o assento do banco fica a 0,49 m e a coxa tem espessura
const QUADRIL = 0.6
// O arremesso: o braço sobe, e as migalhas saem no meio do movimento
const DURACAO_ARREMESSO = 1
const MOMENTO_DAS_MIGALHAS = 0.55
const MIGALHAS_POR_VEZ = 5
const GRAVIDADE = 9.8
const VOO = 0.55

const giro = new Quaternion()
const mao = new Vector3()
// O VRM 0.x fica girado meia volta na cena, então +x local gira o braço para a frente
const lateral = new Vector3(1, 0, 0)

const intervalo = () => 2.5 + Math.random() * 2

// Troca a cor do material MToon, na luz e na sombra
function pintar(material, cor) {
  const novo = material.clone()
  const tom = new Color(cor)
  novo.color?.copy(tom)
  if (novo.uniforms?.litFactor) novo.uniforms.litFactor.value.copy(tom)
  if (novo.uniforms?.shadeColorFactor)
    novo.uniforms.shadeColorFactor.value.copy(tom).multiplyScalar(0.7)
  return novo
}

// O modelo é preparado uma vez só: repetir a preparação mudaria a altura em que ela se senta
const montados = new WeakMap()

function montar(gltf, animacoes) {
  if (montados.has(gltf)) return montados.get(gltf)
  const { vrm, referencia } = prepararVrm(gltf, ALTURA, { largura: LARGURA })
  vrm.scene.traverse((objeto) => {
    if (!objeto.isMesh) return
    const trocar = (m) => {
      const chave = Object.keys(CORES).find((parte) => m.name.includes(parte))
      return chave ? pintar(m, CORES[chave]) : m
    }
    objeto.material = Array.isArray(objeto.material)
      ? objeto.material.map(trocar)
      : trocar(objeto.material)
  })

  const sentada = reanimar({
    origem: animacoes.scene,
    clipe: animacoes.animations.find((c) => c.name === 'Sitting_Idle_Loop'),
    mapa: MAPA_UAL,
    pose: animacoes.animations.find((c) => c.name === 'A_TPose'),
    vrm,
    nome: 'sentada',
  })
  const misturador = new AnimationMixer(vrm.scene)
  misturador.clipAction(sentada).play()
  misturador.update(0)
  vrm.update(0)

  // Coloca o quadril sobre o assento, qualquer que seja a origem do modelo
  referencia.updateMatrixWorld(true)
  const quadril = vrm.humanoid.getRawBoneNode('hips').getWorldPosition(new Vector3())
  vrm.scene.position.set(-quadril.x, QUADRIL - quadril.y, -quadril.z)
  vrm.springBoneManager?.reset()

  const ossos = {
    braco: vrm.humanoid.getNormalizedBoneNode('rightUpperArm'),
    antebraco: vrm.humanoid.getNormalizedBoneNode('rightLowerArm'),
    mao: vrm.humanoid.getRawBoneNode('rightHand'),
  }
  const montagem = { vrm, referencia, misturador, ossos }
  montados.set(gltf, montagem)
  return montagem
}

export default function Senhora({ migalhas }) {
  const gltf = useLoader(GLTFLoader, ARQUIVO, comVrm)
  const animacoes = useLoader(GLTFLoader, ANIMACOES)
  const { vrm, referencia, misturador, ossos } = useMemo(
    () => montar(gltf, animacoes),
    [gltf, animacoes],
  )
  const relogio = useRef({ espera: 1.5, arremesso: -1, jogou: false, piscar: 2, piscando: -1 })

  function jogarMigalhas() {
    ossos.mao.getWorldPosition(mao)
    for (let i = 0; i < MIGALHAS_POR_VEZ; i++) {
      const angulo = Math.random() * Math.PI * 2
      const distancia = Math.sqrt(Math.random()) * POMBOS.raio
      const alvo = {
        x: POMBOS.x + Math.cos(angulo) * distancia,
        z: POMBOS.z + Math.sin(angulo) * distancia,
      }
      const tempo = VOO * (0.85 + Math.random() * 0.3)
      migalhas.lancar({
        x: mao.x,
        y: mao.y,
        z: mao.z,
        vx: (alvo.x - mao.x) / tempo,
        vy: (0 - mao.y) / tempo + 0.5 * GRAVIDADE * tempo,
        vz: (alvo.z - mao.z) / tempo,
      })
    }
  }

  useFrame((_, delta) => {
    const passo = Math.min(delta, 0.1)
    const estado = relogio.current
    misturador.update(passo)
    piscar(vrm, estado, passo)

    if (estado.arremesso < 0) {
      estado.espera -= passo
      if (estado.espera <= 0) {
        estado.arremesso = 0
        estado.jogou = false
      }
    } else {
      // Por cima da animação sentada, o braço direito sobe para a frente e desce num arco
      estado.arremesso += passo
      const fase = Math.min(1, estado.arremesso / DURACAO_ARREMESSO)
      const arco = Math.sin(fase * Math.PI)
      ossos.braco.quaternion.premultiply(giro.setFromAxisAngle(lateral, 1.1 * arco))
      ossos.antebraco.quaternion.premultiply(giro.setFromAxisAngle(lateral, 0.4 * arco))
      if (!estado.jogou && fase >= MOMENTO_DAS_MIGALHAS) {
        vrm.humanoid.update()
        referencia.updateMatrixWorld(true)
        jogarMigalhas()
        estado.jogou = true
      }
      if (fase >= 1) {
        estado.arremesso = -1
        estado.espera = intervalo()
      }
    }
    vrm.update(passo)
  })

  return (
    <group position={[SENHORA.x, 0, SENHORA.z]} rotation={[0, SENHORA.giro, 0]}>
      <primitive object={referencia} />
    </group>
  )
}
