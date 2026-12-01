import { Box3, Group, Vector3 } from 'three'
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm'

export const comVrm = (carregador) => carregador.register((parser) => new VRMLoaderPlugin(parser))

const PISCADA = 0.16

/**
 * Deixa o VRM pronto para a praça: vértices e esqueletos enxutos, virado para +z, com sombra e na
 * altura pedida. Devolve o grupo que posiciona o personagem.
 */
export function prepararVrm(gltf, altura, { largura = 1, sombra = true } = {}) {
  const vrm = gltf.userData.vrm
  VRMUtils.removeUnnecessaryVertices(gltf.scene)
  VRMUtils.combineSkeletons(gltf.scene)
  VRMUtils.rotateVRM0(vrm)
  vrm.scene.traverse((objeto) => {
    if (!objeto.isMesh) return
    objeto.castShadow = sombra
    // A caixa do esqueleto parado não acompanha a animação
    objeto.frustumCulled = false
  })
  const tamanho = new Box3().setFromObject(vrm.scene).getSize(new Vector3())
  const escala = altura / tamanho.y
  vrm.scene.scale.set(escala * largura, escala, escala * largura)
  const referencia = new Group()
  referencia.add(vrm.scene)
  referencia.updateMatrixWorld(true)
  return { vrm, referencia }
}

// Piscadas em intervalos aleatórios; o estado guarda { piscar, piscando }
export function piscar(vrm, estado, dt) {
  estado.piscar -= dt
  if (estado.piscar <= 0 && estado.piscando < 0) {
    estado.piscando = 0
    estado.piscar = 2 + Math.random() * 3.5
  }
  let valor = 0
  if (estado.piscando >= 0) {
    estado.piscando += dt
    valor = Math.sin(Math.min(estado.piscando / PISCADA, 1) * Math.PI)
    if (estado.piscando >= PISCADA) estado.piscando = -1
  }
  vrm.expressionManager?.setValue('blink', valor)
}

const PES = ['leftFoot', 'rightFoot']
const ponto = new Vector3()

function tornozeloMaisBaixo(vrm, referencia) {
  let menor = Infinity
  for (const osso of PES) {
    const no = vrm.humanoid.getRawBoneNode(osso)
    if (!no) continue
    menor = Math.min(menor, referencia.worldToLocal(no.getWorldPosition(ponto)).y)
  }
  return menor
}

// Altura do tornozelo com o personagem em pé, em repouso
export function medirTornozelo(vrm, referencia) {
  vrm.humanoid.resetNormalizedPose()
  vrm.humanoid.update()
  referencia.updateMatrixWorld(true)
  return tornozeloMaisBaixo(vrm, referencia)
}

// Sobe ou desce o modelo para o pé mais baixo ficar no chão, depois de aplicar a animação
export function assentarPes(vrm, referencia, tornozelo) {
  vrm.humanoid.update()
  referencia.updateMatrixWorld(true)
  const menor = tornozeloMaisBaixo(vrm, referencia)
  if (!Number.isFinite(menor)) return
  vrm.scene.position.y += tornozelo - menor
  vrm.scene.updateMatrixWorld(true)
}
