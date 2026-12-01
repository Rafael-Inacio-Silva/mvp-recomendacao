import { AnimationMixer, Vector3 } from 'three'
import { analisarPassada } from './locomocao'

const ponto = new Vector3()

// Toca o clipe quadro a quadro no próprio VRM e mede os pés no espaço da personagem
export function medirPassada(vrm, clipe, referencia, passos = 120) {
  const misturador = new AnimationMixer(vrm.scene)
  const acao = misturador.clipAction(clipe)
  acao.play()
  // Sem os dedos, o pé serve de ponto de contato
  const esquerdo =
    vrm.humanoid.getRawBoneNode('leftToes') || vrm.humanoid.getRawBoneNode('leftFoot')
  const direito =
    vrm.humanoid.getRawBoneNode('rightToes') || vrm.humanoid.getRawBoneNode('rightFoot')
  const amostras = []
  for (let i = 0; i < passos; i++) {
    const t = (clipe.duration * i) / passos
    misturador.setTime(t)
    vrm.humanoid.update()
    referencia.updateMatrixWorld(true)
    const e = referencia.worldToLocal(esquerdo.getWorldPosition(ponto)).clone()
    const d = referencia.worldToLocal(direito.getWorldPosition(ponto)).clone()
    amostras.push({ t, esquerdo: { y: e.y, z: e.z }, direito: { y: d.y, z: d.z } })
  }
  acao.stop()
  misturador.uncacheClip(clipe)
  misturador.uncacheRoot(vrm.scene)
  vrm.humanoid.resetNormalizedPose()
  vrm.humanoid.update()
  return analisarPassada(amostras, clipe.duration)
}
