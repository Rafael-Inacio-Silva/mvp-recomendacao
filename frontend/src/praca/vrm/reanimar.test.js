import {
  AnimationClip,
  AnimationMixer,
  Bone,
  Group,
  Object3D,
  Vector3,
  VectorKeyframeTrack,
} from 'three'
import { describe, expect, it } from 'vitest'
import { reanimar, tirarAvanco } from './reanimar'

// Mapa da origem de teste -> VRM
const MAPA = { Body: 'hips', UpperArmL: 'leftUpperArm', LowerArmL: 'leftLowerArm' }

// VRM mínimo em pose de T: quadril a 0,9 m, braço esquerdo apontando para +x
function vrmFalso() {
  const cena = new Group()
  const raiz = new Object3D()
  const hips = new Object3D()
  hips.name = 'Normalized_hips'
  hips.position.set(0, 0.9, 0)
  const braco = new Object3D()
  braco.name = 'Normalized_leftUpperArm'
  braco.position.set(0.1, 0.4, 0)
  const antebraco = new Object3D()
  antebraco.name = 'Normalized_leftLowerArm'
  antebraco.position.set(0.3, 0, 0)
  cena.add(raiz)
  raiz.add(hips)
  hips.add(braco)
  braco.add(antebraco)
  const ossos = { hips, leftUpperArm: braco, leftLowerArm: antebraco }
  return {
    scene: cena,
    humanoid: {
      normalizedHumanBonesRoot: raiz,
      normalizedHumanBones: Object.fromEntries(
        Object.entries(ossos).map(([k, node]) => [k, { node }]),
      ),
      getNormalizedBoneNode: (osso) => ossos[osso],
      resetNormalizedPose: () => {},
    },
  }
}

// Origem em pose de A: o braço já sai para baixo e para fora, e o corpo fica a 1 m
function origemFalsa() {
  const raiz = new Group()
  const corpo = new Bone()
  corpo.name = 'Body'
  corpo.position.set(0, 1, 0)
  const braco = new Bone()
  braco.name = 'UpperArmL'
  braco.position.set(0.1, 0.4, 0)
  const antebraco = new Bone()
  antebraco.name = 'LowerArmL'
  antebraco.position.set(0.2, -0.2, 0)
  raiz.add(corpo)
  corpo.add(braco)
  braco.add(antebraco)
  return raiz
}

const clipe = new AnimationClip('andar', 1, [
  new VectorKeyframeTrack('Body.position', [0, 1], [0, 1, 0, 0, 1.1, 2]),
])

function direcaoDoBraco(cena) {
  cena.updateMatrixWorld(true)
  const a = cena.getObjectByName('Normalized_leftUpperArm').getWorldPosition(new Vector3())
  const b = cena.getObjectByName('Normalized_leftLowerArm').getWorldPosition(new Vector3())
  return b.sub(a).normalize()
}

describe('reanimar', () => {
  const vrm = vrmFalso()
  const resultado = reanimar({
    origem: origemFalsa(),
    clipe,
    mapa: MAPA,
    vrm,
    quadros: 4,
  })

  it('gera trilhas para os ossos normalizados do VRM', () => {
    const nomes = resultado.tracks.map((t) => t.name)
    expect(nomes).toContain('Normalized_leftUpperArm.quaternion')
    expect(nomes).toContain('Normalized_hips.position')
  })

  it('leva o braço da pose de T para a direção do braço da origem', () => {
    const misturador = new AnimationMixer(vrm.scene)
    misturador.clipAction(resultado).play()
    misturador.setTime(0)
    const d = direcaoDoBraco(vrm.scene)
    const esperado = new Vector3(0.2, -0.2, 0).normalize()
    expect(d.x).toBeCloseTo(esperado.x, 4)
    expect(d.y).toBeCloseTo(esperado.y, 4)
  })

  it('escala a altura do quadril e fecha o laço no lugar', () => {
    const posicao = resultado.tracks.find((t) => t.name === 'Normalized_hips.position').values
    expect(posicao[1]).toBeCloseTo(0.9, 4)
    // Quadro do meio (t = 0,5 s): o corpo a 1,05 m vira 0,945 m no VRM
    expect(posicao[2 * 3 + 1]).toBeCloseTo(0.945, 4)
    // O avanço em z some, e o laço fecha no mesmo ponto
    expect(posicao[posicao.length - 1]).toBeCloseTo(posicao[2], 4)
  })

  it('falha com mensagem clara sem o quadril no mapa', () => {
    expect(() => reanimar({ origem: new Group(), clipe, mapa: MAPA, vrm })).toThrow(/Quadril/)
  })
})

describe('tirarAvanco', () => {
  it('mantém y e zera a deriva de x e z', () => {
    const valores = new Float32Array([0, 1, 0, 1, 2, 1, 2, 1, 2])
    tirarAvanco([0, 0.5, 1], valores)
    expect(Array.from(valores)).toEqual([0, 1, 0, 0, 2, 0, 0, 1, 0])
  })
})
