import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { AnimationMixer, AnimationUtils, Box3, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { POMBOS, SENHORA } from './layout'

// Mesmo modelo da personagem, com outras cores e sentado
const ARQUIVO = '/modelos/personagens/mulher.glb'
const ALTURA = 1.62
const CORES = { Shirt: '#8a76b8', Pants: '#4b3d35', Hair: '#cfcac3', Skin: '#ffe0cf' }
// Mais larga e mais funda que o modelo original, na mesma altura
const CORPO = { largura: 1.55, profundidade: 1.5 }
// Altura do quadril em relação ao chão, com o assento do banco a 0,49 m
const QUADRIL = 0.43
// O arremesso: o braço sobe, e as migalhas saem no meio do movimento
const DURACAO_ARREMESSO = 1
const MOMENTO_DAS_MIGALHAS = 0.55
const MIGALHAS_POR_VEZ = 5
const GRAVIDADE = 9.8
const VOO = 0.55

// No esqueleto deste modelo, girar o braço no eixo z local leva a mão para a frente e para cima
const eixoZ = new Vector3(0, 0, 1)
const giro = new Quaternion()
const mao = new Vector3()

function intervalo() {
  return 2.5 + Math.random() * 2
}

export default function Senhora({ migalhas }) {
  const gltf = useLoader(GLTFLoader, ARQUIVO)
  const relogio = useRef({ espera: 1.5, arremesso: -1, jogou: false })

  const { modelo, misturador, ossos } = useMemo(() => {
    const modelo = clone(gltf.scene)
    modelo.traverse((objeto) => {
      if (!objeto.isMesh) return
      objeto.castShadow = true
      objeto.frustumCulled = false
      const cor = CORES[objeto.material.name]
      if (cor) {
        objeto.material = objeto.material.clone()
        objeto.material.color.set(cor)
      }
    })
    modelo.updateMatrixWorld(true)
    const caixa = new Box3().setFromObject(modelo)
    const escala = ALTURA / (caixa.max.y - caixa.min.y)
    modelo.scale.set(escala * CORPO.largura, escala, escala * CORPO.profundidade)

    const misturador = new AnimationMixer(modelo)
    // A animação começa em pé e senta até os 2 s; o laço usa só o trecho já sentado
    const sentar = gltf.animations.find((c) => c.name.endsWith('Female_Sitting'))
    const quadros = Math.round(sentar.tracks[0].times.length - 1)
    const sentada = AnimationUtils.subclip(sentar, 'sentada', 60, quadros, 24)
    misturador.clipAction(sentada).play()
    misturador.update(0)

    // Coloca o quadril sobre o assento, qualquer que seja a origem do modelo
    const ossos = {
      quadril: modelo.getObjectByName('Hips'),
      // O GLTFLoader tira os pontos dos nomes: UpperArm.R vira UpperArmR
      braco: modelo.getObjectByName('UpperArmR'),
      antebraco: modelo.getObjectByName('LowerArmR'),
      palma: modelo.getObjectByName('PalmR'),
    }
    modelo.updateMatrixWorld(true)
    const quadril = ossos.quadril.getWorldPosition(new Vector3())
    modelo.position.set(-quadril.x, QUADRIL - quadril.y, -quadril.z)
    return { modelo, misturador, ossos }
  }, [gltf])

  function jogarMigalhas() {
    ossos.palma.getWorldPosition(mao)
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
    misturador.update(passo)

    const estado = relogio.current
    if (estado.arremesso < 0) {
      estado.espera -= passo
      if (estado.espera <= 0) {
        estado.arremesso = 0
        estado.jogou = false
      }
      return
    }

    // Por cima da animação sentada, o braço direito sobe e desce num arco
    estado.arremesso += passo
    const fase = Math.min(1, estado.arremesso / DURACAO_ARREMESSO)
    const arco = Math.sin(fase * Math.PI)
    ossos.braco.quaternion.multiply(giro.setFromAxisAngle(eixoZ, 1 * arco))
    ossos.antebraco.quaternion.multiply(giro.setFromAxisAngle(eixoZ, 0.5 * arco))
    if (!estado.jogou && fase >= MOMENTO_DAS_MIGALHAS) {
      modelo.updateMatrixWorld(true)
      jogarMigalhas()
      estado.jogou = true
    }
    if (fase >= 1) {
      estado.arremesso = -1
      estado.espera = intervalo()
    }
  })

  return (
    <group position={[SENHORA.x, 0, SENHORA.z]} rotation={[0, SENHORA.giro, 0]}>
      <primitive object={modelo} />
    </group>
  )
}
