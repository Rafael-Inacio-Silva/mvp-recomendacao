import {
  AnimationClip,
  AnimationMixer,
  Matrix4,
  Quaternion,
  QuaternionKeyframeTrack,
  Vector3,
  VectorKeyframeTrack,
} from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

// Ossos cuja direção de repouso é corrigida: braços, mãos, pernas e pés
const MEMBROS = /Shoulder|Arm|Hand|Leg|Foot|Toes|Thumb|Index|Middle|Ring|Little/

const a = new Vector3()
const b = new Vector3()
const giro = new Quaternion()

const POLEGARES = { leftHand: 'left', rightHand: 'right' }

function polegar(vrm, mao) {
  const lado = POLEGARES[mao]
  return (
    vrm.humanoid.getNormalizedBoneNode(lado + 'ThumbMetacarpal') ||
    vrm.humanoid.getNormalizedBoneNode(lado + 'ThumbProximal')
  )
}

// Direção de um osso até outro, no mundo
function ladoDe(de, para) {
  return para.getWorldPosition(new Vector3()).sub(de.getWorldPosition(new Vector3())).normalize()
}

// Base ortonormal a partir da direção principal e de uma direção auxiliar
function base(principal, auxiliar) {
  const x = principal.clone()
  const z = new Vector3().crossVectors(x, auxiliar).normalize()
  const y = new Vector3().crossVectors(z, x)
  return new Matrix4().makeBasis(x, y, z)
}

// Giro que leva a base de origem à base de destino
function giroEntreBases(de, para) {
  return new Quaternion().setFromRotationMatrix(para.clone().multiply(de.clone().transpose()))
}

// Direção do osso até o primeiro filho, no espaço do mundo
function direcao(no, saida) {
  const filho = no.children.find((c) => c.isBone || c.isObject3D)
  if (!filho) return null
  no.getWorldPosition(a)
  filho.getWorldPosition(b)
  const d = b.sub(a)
  return d.lengthSq() > 1e-10 ? saida.copy(d).normalize() : null
}

// Ossos normalizados do VRM, de cima para baixo, com o osso humanoide pai de cada um
function hierarquiaDoVrm(vrm) {
  const porNo = new Map()
  for (const [osso, { node }] of Object.entries(vrm.humanoid.normalizedHumanBones)) {
    porNo.set(node, osso)
  }
  const ordem = []
  vrm.humanoid.normalizedHumanBonesRoot.traverse((no) => {
    if (!porNo.has(no)) return
    let pai = no.parent
    while (pai && !porNo.has(pai)) pai = pai.parent
    ordem.push({ osso: porNo.get(no), no, pai: pai ? porNo.get(pai) : null })
  })
  return ordem
}

/**
 * Converte um clipe de outro esqueleto para os ossos normalizados de um VRM.
 * O clipe é tocado quadro a quadro na origem; cada osso do VRM recebe a mesma mudança de
 * orientação no mundo, corrigida pela diferença entre as poses de repouso (A ou T).
 *
 * origem: modelo com o esqueleto do clipe; mapa: osso de origem -> osso humanoide do VRM.
 * pose: clipe opcional com a origem em pose de T, usado como repouso no lugar da pose de ligação.
 * O VRM 0.x já deve estar virado para +z (VRMUtils.rotateVRM0).
 */
export function reanimar({
  origem,
  clipe,
  mapa,
  vrm,
  quadros = 30,
  noLugar = true,
  nome = clipe.name,
  pose = null,
}) {
  const fonte = clone(origem)
  // Com um clipe de pose em T, a origem fica na mesma pose de repouso do VRM normalizado
  if (pose) {
    const posando = new AnimationMixer(fonte)
    posando.clipAction(pose).play()
    posando.setTime(0)
  }
  fonte.updateMatrixWorld(true)
  const ossosDaFonte = {}
  for (const [nomeDoOsso, ossoVrm] of Object.entries(mapa)) {
    const no = fonte.getObjectByName(nomeDoOsso)
    if (no) ossosDaFonte[ossoVrm] = no
  }
  if (!ossosDaFonte.hips) throw new Error('Quadril do esqueleto de origem não encontrado')

  vrm.humanoid.resetNormalizedPose()
  vrm.scene.updateMatrixWorld(true)
  const hierarquia = hierarquiaDoVrm(vrm)
  const cenaDoVrm = vrm.scene.getWorldQuaternion(new Quaternion())
  const cenaInversa = cenaDoVrm.clone().invert()

  // Gira a origem para olhar para +z, como o VRM: com +z à frente, a perna esquerda fica em +x
  const frente = new Quaternion()
  const [pernaEsquerda, pernaDireita] = [ossosDaFonte.leftUpperLeg, ossosDaFonte.rightUpperLeg]
  if (pernaEsquerda && pernaDireita) {
    const esquerda = ladoDe(pernaDireita, pernaEsquerda).setY(0).normalize()
    frente.setFromUnitVectors(esquerda, new Vector3(1, 0, 0))
  }
  const noMundoDaOrigem = (no) => frente.clone().multiply(no.getWorldQuaternion(new Quaternion()))

  // Repouso: orientação de cada osso de origem e o giro que leva a direção do VRM à da origem
  const repouso = {}
  const ajuste = {}
  for (const [ossoVrm, no] of Object.entries(ossosDaFonte)) {
    repouso[ossoVrm] = noMundoDaOrigem(no).invert()
    ajuste[ossoVrm] = new Quaternion()
    const noVrm = vrm.humanoid.getNormalizedBoneNode(ossoVrm)
    if (pose || !MEMBROS.test(ossoVrm) || !noVrm) continue
    const deOrigem = direcao(no, new Vector3())?.applyQuaternion(frente)
    const doVrm = direcao(noVrm, new Vector3())
    if (!deOrigem || !doVrm) continue
    ajuste[ossoVrm].setFromUnitVectors(doVrm, deOrigem)
    // Na mão, o polegar também precisa coincidir, para a palma ficar virada para o lado certo
    const polegarDoVrm = POLEGARES[ossoVrm] && polegar(vrm, ossoVrm)
    const polegarDaOrigem = POLEGARES[ossoVrm] && no.children.find((c) => /thumb/i.test(c.name))
    if (polegarDoVrm && polegarDaOrigem) {
      ajuste[ossoVrm] = giroEntreBases(
        base(doVrm, ladoDe(noVrm, polegarDoVrm)),
        base(deOrigem, ladoDe(no, polegarDaOrigem).applyQuaternion(frente)),
      )
    }
  }
  const quadril = ossosDaFonte.hips
  // A escala vem do início das pernas, que é a articulação real nos dois esqueletos
  const pernas = (fonte, nomes) => nomes.map(fonte).filter(Boolean)
  const pernasDaOrigem = pernas((o) => ossosDaFonte[o], ['leftUpperLeg', 'rightUpperLeg'])
  const pernasDoVrm = pernas(
    (o) => vrm.humanoid.getNormalizedBoneNode(o),
    ['leftUpperLeg', 'rightUpperLeg'],
  )
  const alturaMedia = (nos) => nos.reduce((s, n) => s + n.getWorldPosition(a).y, 0) / nos.length
  const escala =
    pernasDaOrigem.length && pernasDoVrm.length
      ? alturaMedia(pernasDoVrm) / alturaMedia(pernasDaOrigem)
      : vrm.humanoid.getNormalizedBoneNode('hips').getWorldPosition(a).y /
        quadril.getWorldPosition(b).y

  const misturador = new AnimationMixer(fonte)
  misturador.clipAction(clipe).play()
  const total = Math.max(2, Math.round(clipe.duration * quadros) + 1)
  const tempos = new Float32Array(total)
  const giros = Object.fromEntries(
    hierarquia.map(({ osso }) => [osso, new Float32Array(total * 4)]),
  )
  const posicoes = new Float32Array(total * 3)
  const noMundo = {}

  for (let k = 0; k < total; k++) {
    const t = (clipe.duration * k) / (total - 1)
    tempos[k] = t
    misturador.setTime(t)
    fonte.updateMatrixWorld(true)
    for (const { osso, pai } of hierarquia) {
      const no = ossosDaFonte[osso]
      // Osso sem par na origem acompanha o pai
      if (!no) {
        noMundo[osso] = pai ? noMundo[pai].clone() : new Quaternion()
      } else {
        noMundo[osso] = noMundoDaOrigem(no).multiply(repouso[osso]).multiply(ajuste[osso])
      }
      // Giro local no espaço do VRM: o pai desfeito e a cena do VRM descontada
      giro
        .copy(pai ? noMundo[pai] : new Quaternion())
        .invert()
        .multiply(noMundo[osso])
      giro.premultiply(cenaInversa).multiply(cenaDoVrm)
      giro.toArray(giros[osso], k * 4)
    }
    // Do mundo para o espaço da cena do VRM, que pode estar girada e em outra escala
    vrm.scene.worldToLocal(
      quadril.getWorldPosition(a).applyQuaternion(frente).multiplyScalar(escala),
    )
    a.toArray(posicoes, k * 3)
  }
  misturador.stopAllAction()
  misturador.uncacheRoot(fonte)
  if (noLugar) tirarAvanco(tempos, posicoes)

  const trilhas = hierarquia
    .filter(({ osso }) => ossosDaFonte[osso] || osso === 'spine' || osso === 'upperChest')
    .map(
      ({ osso, no }) => new QuaternionKeyframeTrack(no.name + '.quaternion', tempos, giros[osso]),
    )
  const noDoQuadril = vrm.humanoid.getNormalizedBoneNode('hips')
  trilhas.push(new VectorKeyframeTrack(noDoQuadril.name + '.position', tempos, posicoes))
  return new AnimationClip(nome, clipe.duration, trilhas)
}

// Subtrai a tendência linear de x e z, para o primeiro e o último quadro coincidirem
export function tirarAvanco(tempos, valores) {
  const n = tempos.length
  if (n < 2) return valores
  const inicio = tempos[0]
  const total = tempos[n - 1] - inicio || 1
  for (const eixo of [0, 2]) {
    const avanco = valores[(n - 1) * 3 + eixo] - valores[eixo]
    for (let k = 0; k < n; k++) valores[k * 3 + eixo] -= avanco * ((tempos[k] - inicio) / total)
  }
  return valores
}
